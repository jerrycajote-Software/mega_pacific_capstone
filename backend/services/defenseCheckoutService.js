// Service for managing the toggleable PayPal Payment Test checkout charge override

const prisma = require("../config/db");
const { roundCurrency } = require("./paymentCalculationService");

const DEFENSE_CHECKOUT_SETTING_KEY = "defense_test_checkout_enabled";
const DEFAULT_DEFENSE_TEST_AMOUNT_PHP = 20;

// Parse boolean-like setting strings safely
const parseSettingBoolean = (rawValue) => {
  const normalized = String(rawValue || "").trim().toLowerCase();
  return normalized === "true" || normalized === "enabled" || normalized === "1";
};

// Resolve the fixed peso test amount from environment config with a safe ₱20.00 default
const getConfiguredDefenseAmountPhp = () => {
  const parsed = Number(process.env.DEFENSE_TEST_CHECKOUT_AMOUNT_PHP);
  if (!Number.isNaN(parsed) && Number.isFinite(parsed) && parsed >= 1) {
    return roundCurrency(parsed);
  }
  return DEFAULT_DEFENSE_TEST_AMOUNT_PHP;
};

// Read whether Payment test checkout mode (₱20.00 PayPal charge) is currently active
const getDefenseTestCheckoutConfig = async () => {
  const amountPhp = getConfiguredDefenseAmountPhp();
  const envDefaultEnabled = parseSettingBoolean(process.env.DEFENSE_TEST_CHECKOUT_ENABLED);

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: DEFENSE_CHECKOUT_SETTING_KEY }
    });

    if (!setting) {
      return {
        enabled: envDefaultEnabled,
        amountPhp
      };
    }

    return {
      enabled: parseSettingBoolean(setting.value),
      amountPhp
    };
  } catch (error) {
    console.warn("Failed to read defense_test_checkout_enabled setting, using env default:", error.message);
    return {
      enabled: envDefaultEnabled,
      amountPhp
    };
  }
};

// Resolve the final peso amount to charge at PayPal while preserving real order totals
const resolveDefenseCheckoutPayablePhp = async (standardPayNowPhp) => {
  const numericStandard = roundCurrency(standardPayNowPhp);
  const config = await getDefenseTestCheckoutConfig();

  if (config.enabled) {
    return {
      isDefenseTestCharge: true,
      payableAmountPhp: config.amountPhp,
      standardPayNowPhp: numericStandard
    };
  }

  return {
    isDefenseTestCharge: false,
    payableAmountPhp: numericStandard,
    standardPayNowPhp: numericStandard
  };
};

module.exports = {
  DEFENSE_CHECKOUT_SETTING_KEY,
  DEFAULT_DEFENSE_TEST_AMOUNT_PHP,
  getDefenseTestCheckoutConfig,
  resolveDefenseCheckoutPayablePhp
};
