const assert = require("assert");
const {
  isRefundAuditExpense,
  splitOperatingAndRefundExpenses,
  computeOrderGatewayFee,
  computeProfitSummary,
  roundCurrency
} = require("../services/financialSummaryService");
const {
  computeOrderFinancialBreakdown,
  buildAllProductSalesBreakdown
} = require("../services/profitBreakdownService");

// Run deterministic unit assertions for profit computation, PayPal fees, and all-product sales math
const runProfitBreakdownTests = () => {
  console.log("Running Profit & Product Sales Breakdown Unit Tests...");

  // Test 1: Custom-length per-meter roofing calculation + derived delivery fee
  const customLengthOrder = {
    id: 101,
    total: 5250.0,
    status: "completed",
    paymentStatus: "paid",
    paymentMode: "PayPal - Full Payment (PayPal (Capture ID: CAP101))",
    fulfillmentType: "Delivery",
    createdAt: new Date("2026-11-24T12:00:00Z"),
    customerName: "Juan Dela Cruz",
    items: [
      {
        productId: 1,
        quantity: 4,
        price: 250.0,
        customLength: 5.0,
        thickness: "0.40mm",
        color: "Marshall Dark Gray",
        product: { id: 1, name: "Mega Rib", type: "Rib Type", unit: "per meter", isPreOrder: true, stock: 50 }
      }
    ]
  };

  const order101 = computeOrderFinancialBreakdown(customLengthOrder, {});
  assert.strictEqual(order101.productSubtotal, 5000.0, "Custom-length subtotal must equal price * customLength * qty (5000.00)");
  assert.strictEqual(order101.deliveryFee, 250.0, "Derived delivery fee must equal order.total - productSubtotal (250.00)");
  assert.strictEqual(order101.collectedProductSales, 5000.0);
  assert.strictEqual(order101.collectedDeliveryFee, 250.0);
  assert.strictEqual(order101.collectedAmount, 5250.0);

  // Test 2: Exact PayPal Philippines gateway fee math (matches ₱47.60 -> ₱16.86 fee / ₱30.74 net)
  const smallPaypalOrder = {
    id: 102,
    total: 47.60,
    status: "completed",
    paymentStatus: "paid",
    paymentMode: "PayPal - Full Payment (PayPal (Capture ID: CAP102))",
    fulfillmentType: "Pickup",
    createdAt: new Date("2026-11-24T13:15:00Z"),
    customerName: "Cedric Torres",
    items: [
      {
        productId: 2,
        quantity: 1,
        price: 47.60,
        customLength: null,
        product: { id: 2, name: "Gutter Sealant", type: "Accessories", unit: "piece", isPreOrder: false, stock: 20 }
      }
    ]
  };

  const fee102 = computeOrderGatewayFee(smallPaypalOrder, {});
  assert.strictEqual(fee102.gatewayFee, 16.86, "PayPal fee on ₱47.60 must be exactly ₱16.86 (3.9% + ₱15.00)");
  assert.strictEqual(fee102.netCollectedAmount, 30.74, "Net received on ₱47.60 PayPal order must be ₱30.74");

  // Test 3: Persisted live PayPal capture fee override takes precedence over formula
  const fee102Captured = computeOrderGatewayFee(smallPaypalOrder, {
    102: { gatewayFeePhp: 17.09, netAmountPhp: 30.51, provider: "PayPal" }
  });
  assert.strictEqual(fee102Captured.gatewayFee, 17.09, "Persisted PayPal capture fee must take precedence");
  assert.strictEqual(fee102Captured.feeSource, "paypal_capture");

  // Test 4: Odd-centavo 50% downpayment split balances to ₱0.00 variance and PayPal fee applies only to online 50%
  const partial50Order = {
    id: 103,
    total: 1281.05,
    status: "processing",
    paymentStatus: "50% Downpayment Paid",
    paymentMode: "Cash on Delivery (50% Downpayment via PayPal (Capture ID: CAP103), 50% on Delivery)",
    fulfillmentType: "Pickup",
    createdAt: new Date("2026-11-25T10:00:00Z"),
    customerName: "Maria Santos",
    items: [
      {
        productId: 3,
        quantity: 1,
        price: 1281.05,
        customLength: null,
        product: { id: 3, name: "Ridge Roll", type: "Bended Accessories", unit: "piece", isPreOrder: false, stock: 15 }
      }
    ]
  };

  const order103 = computeOrderFinancialBreakdown(partial50Order, {});
  assert.strictEqual(order103.collectedAmount, 640.53, "Collected 50% must round cleanly to ₱640.53");
  assert.strictEqual(
    roundCurrency(order103.collectedProductSales + order103.collectedDeliveryFee + order103.collectedAdjustment),
    order103.collectedAmount,
    "Order components must reconcile exactly with collectedAmount"
  );
  assert.strictEqual(order103.paypalGrossAmount, 640.53, "PayPal gross must only cover the 50% online downpayment");
  assert.strictEqual(order103.gatewayFee, 39.98, "PayPal fee on ₱640.53 must equal round(640.53 * 0.039 + 15) = ₱39.98");

  // Test 5: Cash on Delivery non-PayPal order incurs ₱0.00 PayPal gateway fee
  const codOrder = {
    id: 104,
    total: 2000.0,
    status: "completed",
    paymentStatus: "paid",
    paymentMode: "Cash on Delivery",
    fulfillmentType: "Delivery",
    createdAt: new Date("2026-11-26T09:00:00Z"),
    items: []
  };
  const fee104 = computeOrderGatewayFee(codOrder, {});
  assert.strictEqual(fee104.gatewayFee, 0, "Cash on Delivery must have ₱0.00 PayPal gateway fee");

  // Test 6: All-product sales aggregation preserves all products & custom meters
  const allProducts = buildAllProductSalesBreakdown([customLengthOrder, smallPaypalOrder, partial50Order], {});
  assert.strictEqual(allProducts.length, 3, "All 3 distinct products must be returned");
  const megaRib = allProducts.find((p) => p.name === "Mega Rib");
  assert.ok(megaRib, "Mega Rib must exist in product breakdown");
  assert.strictEqual(megaRib.totalMeters, 20, "4 sheets * 5.0m must total 20 linear meters");
  assert.strictEqual(megaRib.collectedRevenue, 5000.0);

  // Test 7: Refund audit expense rows are excluded from Operating Expenses to prevent double-subtraction
  const expenses = [
    { id: 1, reference: "EXP-1001", category: "Logistics", amount: 1200.0, status: "Approved" },
    { id: 2, reference: "EXP-REF-44", category: "Refund", amount: 6000.0, status: "Approved" },
    { id: 3, reference: "EXP-1002", category: "Office", amount: 300.0, status: "Approved" }
  ];

  assert.strictEqual(isRefundAuditExpense(expenses[1]), true);
  assert.strictEqual(isRefundAuditExpense(expenses[0]), false);

  const split = splitOperatingAndRefundExpenses(expenses);
  assert.strictEqual(split.operatingExpenses.length, 2);
  assert.strictEqual(split.refundAuditCount, 1);
  assert.strictEqual(split.refundAuditTotal, 6000.0);

  const summary = computeProfitSummary({
    totalRevenue: 5250.0,
    totalGatewayFees: 219.75,
    expenses
  });
  assert.strictEqual(summary.totalExpenses, 1500.0, "Operating expenses must exclude the ₱6,000 refund audit record");
  assert.strictEqual(summary.netRevenueAfterGatewayFees, 5030.25);
  assert.strictEqual(summary.netProfit, 3530.25, "Net profit must equal 5250 - 219.75 - 1500 = 3530.25");
  assert.strictEqual(summary.vat12, 562.50, "Est. 12% VAT on 5250.00 must equal round(5250 * 12 / 112) = 562.50");

  console.log("ALL PROFIT & PRODUCT SALES BREAKDOWN TESTS PASSED!");
};

runProfitBreakdownTests();
