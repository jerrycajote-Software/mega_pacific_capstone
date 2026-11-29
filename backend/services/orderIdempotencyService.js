const prisma = require("../config/db");
const { formatOrderNumber } = require("../utils/orderNumberFormatter");

const IDEMPOTENCY_PREFIX = "order_idempotency_";
const PAYMONGO_PREFIX = "order_paymongo_";
const GATEWAY_FEE_PREFIX = "order_gateway_fee_";

const roundCurrencyValue = (value) => Math.round((Number(value) || 0) * 100) / 100;

// Sanitize client-generated idempotency keys to safe alphanumeric tokens
const sanitizeIdempotencyToken = (rawToken) => {
  if (!rawToken || typeof rawToken !== "string") return null;
  const cleaned = rawToken.trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if (cleaned.length < 8 || cleaned.length > 90) return null;
  return cleaned;
};

const buildRequestSettingKey = (clientRequestId) => {
  const token = sanitizeIdempotencyToken(clientRequestId);
  return token ? `${IDEMPOTENCY_PREFIX}${token}` : null;
};

const buildPaymongoSettingKey = (paymentIntentId) => {
  const token = sanitizeIdempotencyToken(paymentIntentId);
  return token ? `${PAYMONGO_PREFIX}${token}` : null;
};

// Collect unique gateway idempotency keys from single or multiple payment identifiers
const collectGatewaySettingKeys = ({ paymentIntentId, paymentIntentIds = [] }) => {
  const candidates = [
    paymentIntentId,
    ...(Array.isArray(paymentIntentIds) ? paymentIntentIds : [])
  ];
  const uniqueKeys = new Set();

  for (const candidate of candidates) {
    const key = buildPaymongoSettingKey(candidate);
    if (key) {
      uniqueKeys.add(key);
    }
  }

  return Array.from(uniqueKeys);
};

// Check whether any gateway payment identifier has already been claimed by an existing order
const findGatewayPaymentClaim = async ({ paymentIntentId, paymentIntentIds = [] }) => {
  const gatewayKeys = collectGatewaySettingKeys({ paymentIntentId, paymentIntentIds });
  if (gatewayKeys.length === 0) return null;

  const settings = await prisma.systemSetting.findMany({
    where: { key: { in: gatewayKeys } }
  });

  for (const setting of settings) {
    try {
      const parsed = JSON.parse(setting.value);
      const savedOrderId = parseInt(parsed?.orderId, 10);
      const savedUserId = parseInt(parsed?.userId, 10);
      if (Number.isNaN(savedOrderId)) continue;

      return {
        key: setting.key,
        orderId: savedOrderId,
        userId: Number.isNaN(savedUserId) ? null : savedUserId
      };
    } catch {
      // Ignore malformed legacy entries
    }
  }

  return null;
};

// Look up an already-created order matching this checkout request ID or payment gateway IDs
const findExistingOrderByIdempotency = async ({
  userId,
  clientRequestId,
  paymentIntentId,
  paymentIntentIds = []
}) => {
  const keysToCheck = [
    buildRequestSettingKey(clientRequestId),
    ...collectGatewaySettingKeys({ paymentIntentId, paymentIntentIds })
  ].filter(Boolean);

  if (keysToCheck.length === 0) return null;

  const settings = await prisma.systemSetting.findMany({
    where: { key: { in: keysToCheck } }
  });

  for (const setting of settings) {
    try {
      const parsed = JSON.parse(setting.value);
      const savedOrderId = parseInt(parsed?.orderId, 10);
      const savedUserId = parseInt(parsed?.userId, 10);
      if (Number.isNaN(savedOrderId)) continue;
      if (userId && !Number.isNaN(savedUserId) && savedUserId !== parseInt(userId, 10)) {
        continue;
      }

      const existingOrder = await prisma.order.findUnique({
        where: { id: savedOrderId },
        include: {
          items: {
            include: {
              product: { select: { id: true, name: true, type: true } },
              variant: { select: { id: true, name: true, price: true } }
            }
          },
          user: {
            select: {
              id: true,
              email: true,
              customerProfile: { select: { name: true } }
            }
          }
        }
      });

      if (existingOrder) {
        return existingOrder;
      }
    } catch {
      // Ignore malformed legacy entries
    }
  }

  return null;
};

// Persist checkout idempotency keys and optional gateway fee metadata inside the order transaction
const recordOrderIdempotencyInTx = async (
  tx,
  {
    orderId,
    userId,
    clientRequestId,
    paymentIntentId,
    paymentIntentIds = [],
    gatewayFeePhp = null,
    netAmountPhp = null,
    paymentProvider = null
  }
) => {
  const entries = [];
  const reqKey = buildRequestSettingKey(clientRequestId);
  const gatewayKeys = collectGatewaySettingKeys({ paymentIntentId, paymentIntentIds });
  const parsedOrderId = parseInt(orderId, 10);
  const serializedValue = JSON.stringify({
    orderId: parsedOrderId,
    userId: parseInt(userId, 10),
    createdAt: new Date().toISOString()
  });

  if (reqKey) {
    entries.push({
      key: reqKey,
      value: serializedValue,
      description: `Checkout idempotency record for Order ${formatOrderNumber(parsedOrderId)}`
    });
  }

  for (const gatewayKey of gatewayKeys) {
    entries.push({
      key: gatewayKey,
      value: serializedValue,
      description: `Payment gateway transaction linkage for Order ${formatOrderNumber(parsedOrderId)}`
    });
  }

  for (const entry of entries) {
    await tx.systemSetting.create({ data: entry });
  }

  if (!Number.isNaN(parsedOrderId) && typeof gatewayFeePhp === "number" && !Number.isNaN(gatewayFeePhp) && gatewayFeePhp >= 0) {
    const feeKey = `${GATEWAY_FEE_PREFIX}${parsedOrderId}`;
    const feePayload = JSON.stringify({
      orderId: parsedOrderId,
      gatewayFeePhp: roundCurrencyValue(gatewayFeePhp),
      netAmountPhp: typeof netAmountPhp === "number" && !Number.isNaN(netAmountPhp) ? roundCurrencyValue(netAmountPhp) : null,
      provider: paymentProvider || "PayPal",
      recordedAt: new Date().toISOString()
    });
    const feeDescription = `Verified gateway processing fee for Order ${formatOrderNumber(parsedOrderId)}`;

    await tx.systemSetting.upsert({
      where: { key: feeKey },
      update: { value: feePayload, description: feeDescription },
      create: { key: feeKey, value: feePayload, description: feeDescription }
    });
  }
};

// Load persisted gateway processing fees keyed by order ID
const loadOrderGatewayFeeMap = async (orderIds = []) => {
  const feeMap = {};
  try {
    let settings = [];
    if (Array.isArray(orderIds) && orderIds.length > 0) {
      const keys = Array.from(
        new Set(
          orderIds
            .map((id) => parseInt(id, 10))
            .filter((id) => !Number.isNaN(id) && id > 0)
            .map((id) => `${GATEWAY_FEE_PREFIX}${id}`)
        )
      );
      if (keys.length === 0) return feeMap;
      settings = await prisma.systemSetting.findMany({
        where: { key: { in: keys } }
      });
    } else {
      settings = await prisma.systemSetting.findMany({
        where: { key: { startsWith: GATEWAY_FEE_PREFIX } }
      });
    }

    for (const setting of settings) {
      try {
        const parsed = JSON.parse(setting.value);
        const oid = parseInt(parsed?.orderId, 10);
        const fee = Number(parsed?.gatewayFeePhp);
        if (!Number.isNaN(oid) && oid > 0 && !Number.isNaN(fee) && fee >= 0) {
          feeMap[oid] = {
            gatewayFeePhp: roundCurrencyValue(fee),
            netAmountPhp:
              parsed?.netAmountPhp !== null && parsed?.netAmountPhp !== undefined && !Number.isNaN(Number(parsed.netAmountPhp))
                ? roundCurrencyValue(parsed.netAmountPhp)
                : null,
            provider: parsed?.provider || "PayPal"
          };
        }
      } catch {
        // Ignore malformed gateway fee records
      }
    }
  } catch (err) {
    console.warn("Could not load persisted order gateway fee records:", err.message);
  }
  return feeMap;
};

module.exports = {
  GATEWAY_FEE_PREFIX,
  sanitizeIdempotencyToken,
  findGatewayPaymentClaim,
  findExistingOrderByIdempotency,
  recordOrderIdempotencyInTx,
  loadOrderGatewayFeeMap
};
