const assert = require("assert");
const prisma = require("../config/db");
const { requestOrderRefund } = require("../controllers/customer/refundRequestController");
const {
  approveOrderRefundRequest,
  rejectOrderRefundRequest
} = require("../controllers/sales/refundRequestController");
const { approveOrder } = require("../controllers/sales/orderController");
const { verifyPayment } = require("../controllers/finance/orderController");
const { formatOrderNumber } = require("../utils/orderNumberFormatter");

// Create a minimal Express mock response object that captures HTTP status and JSON body
const createMockRes = () => {
  const result = { statusCode: null, body: null };
  const res = {
    status: (code) => {
      result.statusCode = code;
      return {
        json: (data) => {
          result.body = data;
        }
      };
    }
  };
  return { res, result };
};

// Create a mock Express app carrying a lightweight Socket.IO emitter
const createMockApp = () => ({
  get: (key) => {
    if (key === "io") {
      const mockIo = {
        to: () => mockIo,
        emit: () => {}
      };
      return mockIo;
    }
    return null;
  }
});

const runCustomerRefundRequestVerification = async () => {
  console.log("Starting Customer Refund Request Automated Verification Suite...");

  let customerUser = null;
  let salesUser = null;
  let pendingOrder = null;
  let pendingApproveOrder = null;
  let salesApprovedOrder = null;
  let processingOrder = null;
  const mockApp = createMockApp();

  try {
    customerUser = await prisma.user.upsert({
      where: { email: "cust_refund_req_test@megapacific.test" },
      update: {},
      create: {
        email: "cust_refund_req_test@megapacific.test",
        password: "hashed_dummy_password",
        role: "customer",
        customerProfile: {
          create: {
            name: "Customer Refund Test",
            contactNumber: "09171234567"
          }
        }
      }
    });

    salesUser = await prisma.user.upsert({
      where: { email: "sales_refund_req_test@megapacific.test" },
      update: {},
      create: {
        email: "sales_refund_req_test@megapacific.test",
        password: "hashed_dummy_password",
        role: "sales",
        salesProfile: {
          create: {
            name: "Sales Reviewer Test",
            contactNumber: "09181234567"
          }
        }
      }
    });

    pendingOrder = await prisma.order.create({
      data: {
        userId: customerUser.id,
        total: 10000,
        status: "pending",
        paymentStatus: "paid",
        paymentMode: "PayPal - Full Payment (PayPal (Capture ID: TESTCAP1))",
        fulfillmentType: "Delivery",
        customerName: "Customer Refund Test",
        customerEmail: customerUser.email
      }
    });

    pendingApproveOrder = await prisma.order.create({
      data: {
        userId: customerUser.id,
        total: 8000,
        status: "pending",
        paymentStatus: "50% Downpayment Paid",
        paymentMode: "Cash on Delivery (50% Downpayment via GCash (09171234567), 50% on Delivery)",
        fulfillmentType: "Delivery",
        customerName: "Customer Refund Test",
        customerEmail: customerUser.email
      }
    });

    salesApprovedOrder = await prisma.order.create({
      data: {
        userId: customerUser.id,
        total: 8000,
        status: "sales_approved",
        paymentStatus: "50% Downpayment Paid",
        paymentMode: "Cash on Delivery (50% Downpayment via GCash (09171234567), 50% on Delivery)",
        fulfillmentType: "Delivery",
        customerName: "Customer Refund Test",
        customerEmail: customerUser.email
      }
    });

    processingOrder = await prisma.order.create({
      data: {
        userId: customerUser.id,
        total: 5000,
        status: "processing",
        paymentStatus: "paid",
        paymentMode: "PayPal - Full Payment (PayPal (Capture ID: TESTCAP2))",
        fulfillmentType: "Delivery",
        customerName: "Customer Refund Test",
        customerEmail: customerUser.email
      }
    });

    console.log("PASS: Created test users and orders.");

    // 1. Customer submits refund request on pending order
    {
      const { res, result } = createMockRes();
      await requestOrderRefund(
        {
          params: { id: String(pendingOrder.id) },
          body: { reason: "Ordered wrong thickness by mistake" },
          user: { id: customerUser.id, userId: customerUser.id, role: "customer" },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 201, "Submitting refund request on pending order should return 201");
      assert.strictEqual(result.body.success, true);
      assert.strictEqual(result.body.data.status, "pending");
      assert.strictEqual(result.body.data.requestedAmount, 9595, "PayPal net refundable amount must deduct 3.9% + ₱15.00 fee (₱9,595)");
      console.log(`PASS: Customer submitted PayPal refund request for ${formatOrderNumber(pendingOrder.id)} (₱9,595 net).`);
    }

    // 2. Duplicate refund request on same order is blocked
    {
      const { res, result } = createMockRes();
      await requestOrderRefund(
        {
          params: { id: String(pendingOrder.id) },
          body: { reason: "Duplicate request attempt" },
          user: { id: customerUser.id, userId: customerUser.id, role: "customer" },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 409, "Duplicate refund request must be blocked with 409");
      console.log("PASS: Duplicate refund request blocked cleanly.");
    }

    // 3. Sales cannot approveOrder while refund request is pending
    {
      const { res, result } = createMockRes();
      await approveOrder(
        {
          params: { id: String(pendingOrder.id) },
          user: { id: salesUser.id, userId: salesUser.id, role: "sales" },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 409, "Sales approveOrder must block with 409 while refund request is pending");
      console.log("PASS: Sales approveOrder blocked while refund request is pending.");
    }

    // 4. Sales rejects refund request with processing explanation
    {
      const { res, result } = createMockRes();
      await rejectOrderRefundRequest(
        {
          params: { id: String(pendingOrder.id) },
          body: { salesNotes: "The order is already being processed" },
          user: { id: salesUser.id, userId: salesUser.id, role: "sales" },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 200, "Rejecting refund request should return 200");
      assert.strictEqual(result.body.data.refundRequest.status, "rejected");

      const refreshedPendingOrder = await prisma.order.findUnique({ where: { id: pendingOrder.id } });
      assert.strictEqual(refreshedPendingOrder.status, "pending", "Order must remain active after refund rejection");
      console.log("PASS: Sales rejected refund request and kept order active.");
    }

    // 5. Customer cannot submit a second refund request after rejection
    {
      const { res, result } = createMockRes();
      await requestOrderRefund(
        {
          params: { id: String(pendingOrder.id) },
          body: { reason: "Trying again after rejection" },
          user: { id: customerUser.id, userId: customerUser.id, role: "customer" },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 409, "Re-requesting after rejection must be blocked with 409");
      console.log("PASS: Re-requesting refund on the same order blocked after rejection.");
    }

    // 6. Customer submits refund request on a pending 50% downpayment order
    {
      const { res, result } = createMockRes();
      await requestOrderRefund(
        {
          params: { id: String(pendingApproveOrder.id) },
          body: { reason: "Project schedule changed" },
          user: { id: customerUser.id, userId: customerUser.id, role: "customer" },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 201, "Submitting refund request on pending 50% order should return 201");
      assert.strictEqual(result.body.data.requestedAmount, 4000, "50% downpayment refundable amount must be ₱4,000");
      console.log("PASS: Customer submitted refund request on pending 50% order (₱4,000 refundable).");
    }

    // 7. Sales approves refund request on pending 50% order
    {
      const { res, result } = createMockRes();
      await approveOrderRefundRequest(
        {
          params: { id: String(pendingApproveOrder.id) },
          body: { salesNotes: "Approved before Sales order confirmation" },
          user: { id: salesUser.id, userId: salesUser.id, role: "sales" },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 200, "Approving refund request should return 200");
      assert.strictEqual(result.body.data.order.status, "cancelled");
      assert.strictEqual(result.body.data.order.paymentStatus, "refund_pending");
      assert.strictEqual(result.body.data.refundRequest.status, "approved");

      const financeRefund = await prisma.refund.findUnique({
        where: { orderId: pendingApproveOrder.id }
      });
      assert.ok(financeRefund, "Finance Refund record must be created");
      assert.strictEqual(financeRefund.status, "pending");
      assert.strictEqual(financeRefund.amount, 4000);
      console.log("PASS: Sales approved refund request, cancelled order, and queued Finance refund of ₱4,000.");
    }

    // 8. Customer cannot submit refund request once Sales has already approved the order
    {
      const { res, result } = createMockRes();
      await requestOrderRefund(
        {
          params: { id: String(salesApprovedOrder.id) },
          body: { reason: "Trying to cancel after Sales approval" },
          user: { id: customerUser.id, userId: customerUser.id, role: "customer" },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 400, "Refund request on sales_approved order must return 400");
      console.log("PASS: Refund request on sales_approved order blocked with 400.");
    }

    // 9. Finance cannot verifyPayment if a pending refund request exists on a sales_approved order
    {
      await prisma.orderRefundRequest.create({
        data: {
          orderId: salesApprovedOrder.id,
          userId: customerUser.id,
          reason: "Legacy pending request guard check",
          requestedAmount: 4000,
          status: "pending"
        }
      });

      const { res, result } = createMockRes();
      await verifyPayment(
        {
          params: { id: String(salesApprovedOrder.id) },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 409, "Finance verifyPayment must block with 409 while refund request is pending");
      console.log("PASS: Finance verifyPayment blocked while refund request is pending.");
    }

    // 10. Customer cannot submit refund request on processing order
    {
      const { res, result } = createMockRes();
      await requestOrderRefund(
        {
          params: { id: String(processingOrder.id) },
          body: { reason: "Late cancellation" },
          user: { id: customerUser.id, userId: customerUser.id, role: "customer" },
          app: mockApp
        },
        res
      );
      assert.strictEqual(result.statusCode, 400, "Refund request on processing order must return 400");
      console.log("PASS: Refund request on processing order blocked with 400.");
    }

    console.log("\nALL CUSTOMER REFUND REQUEST VERIFICATION CHECKS PASSED!");
  } catch (error) {
    console.error("TEST FAILED:", error);
    process.exitCode = 1;
  } finally {
    const orderIds = [
      pendingOrder?.id,
      pendingApproveOrder?.id,
      salesApprovedOrder?.id,
      processingOrder?.id
    ].filter(Boolean);
    if (orderIds.length > 0) {
      await prisma.orderRefundRequest.deleteMany({ where: { orderId: { in: orderIds } } }).catch(() => {});
      await prisma.refund.deleteMany({ where: { orderId: { in: orderIds } } }).catch(() => {});
      await prisma.order.deleteMany({ where: { id: { in: orderIds } } }).catch(() => {});
    }
    if (customerUser?.id) {
      await prisma.user.delete({ where: { id: customerUser.id } }).catch(() => {});
    }
    if (salesUser?.id) {
      await prisma.user.delete({ where: { id: salesUser.id } }).catch(() => {});
    }
    await prisma.$disconnect();
    console.log("Test cleanup completed.");
  }
};

runCustomerRefundRequestVerification();
