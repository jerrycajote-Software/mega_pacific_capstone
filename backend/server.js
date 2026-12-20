const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

const LOCAL_DEV_ORIGIN_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

// Build a normalized allowlist of frontend origins from environment configuration
const buildAllowedOrigins = () => {
  const rawOrigins = [
    process.env.FRONTEND_URL,
    process.env.CORS_ALLOWED_ORIGINS
  ]
    .filter(Boolean)
    .join(",");

  return rawOrigins
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
};

const allowedOrigins = buildAllowedOrigins();
const isProductionEnv = process.env.NODE_ENV === "production";

// Allow configured origins in all environments and localhost origins during local development
const validateCorsOrigin = (origin, callback) => {
  if (!origin) {
    return callback(null, true);
  }

  const normalizedOrigin = origin.replace(/\/+$/, "");
  if (allowedOrigins.includes(normalizedOrigin)) {
    return callback(null, true);
  }

  if (!isProductionEnv && LOCAL_DEV_ORIGIN_PATTERN.test(normalizedOrigin)) {
    return callback(null, true);
  }

  return callback(null, false);
};

// Apply defensive HTTP security headers on every Express response
const securityHeadersMiddleware = (req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
};

const corsOptions = {
  origin: validateCorsOrigin,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  credentials: true
};

const app = express();
app.disable("x-powered-by");
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: validateCorsOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true
  },
});

app.set("io", io);

const PORT = process.env.PORT || 5000;
const requestMonitorMiddleware = require("./middleware/requestMonitorMiddleware");
const { globalErrorMiddleware, registerProcessErrorTracers } = require("./middleware/globalErrorMiddleware");

registerProcessErrorTracers();

app.use(securityHeadersMiddleware);
app.use(cors(corsOptions));
app.use(express.json({
  limit: "100mb",
  verify: (req, _res, buf) => {
    // Capture raw request body only for PayMongo webhook signature verification
    if (req.originalUrl?.startsWith("/api/payments/paymongo/webhook")) {
      req.rawBody = buf.toString("utf8");
    }
  }
}));
app.use(express.urlencoded({ limit: "100mb", extended: true }));
app.use(requestMonitorMiddleware);

const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/admin/dashboardRoutes");
const userRoutes = require("./routes/admin/userRoutes");
const accountRoutes = require("./routes/admin/accountRoutes");
const adminSettingRoutes = require("./routes/admin/settingRoutes");
const salesDashboardRoutes = require("./routes/sales/dashboardRoutes");
const salesReviewRoutes = require("./routes/sales/reviewRoutes");
const salesOrderRoutes = require("./routes/sales/orderRoutes");
const salesPreOrderProductRoutes = require("./routes/sales/preOrderProductRoutes");
const ownerRoutes = require("./routes/owner/ownerRoutes");
const customerProductRoutes = require("./routes/customer/productRoutes");
const customerOrderRoutes = require("./routes/customer/orderRoutes");
const customerReviewRoutes = require("./routes/customer/reviewRoutes");
const inquiryRoutes = require("./routes/inquiryRoutes");
const systemRoutes = require("./routes/systemRoutes");
const superadminRoutes = require("./routes/superadminRoutes");
const financeRoutes = require("./routes/financeRoutes");
const logisticRoutes = require("./routes/logisticRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const monitoringRoutes = require("./routes/monitoringRoutes");
const errorReportRoutes = require("./routes/errorReportRoutes");
const adminErrorReportRoutes = require("./routes/admin/errorReportRoutes");
const customerAccountDeletionRoutes = require("./routes/customer/accountDeletionRoutes");
const adminAccountDeletionRoutes = require("./routes/admin/accountDeletionRoutes");
const staffSupportRoutes = require("./routes/staffSupportRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/owner", ownerRoutes);
app.use("/api/admin/dashboard", dashboardRoutes);
app.use("/api/admin/users", userRoutes);
app.use("/api/admin/accounts", accountRoutes);
app.use("/api/admin/sales", accountRoutes);
app.use("/api/admin/saless", accountRoutes);
app.use("/api/admin/settings", adminSettingRoutes);
app.use("/api/sales/dashboard", salesDashboardRoutes);
app.use("/api/sales/reviews", salesReviewRoutes);
app.use("/api/sales/orders", salesOrderRoutes);
app.use("/api/sales/pre-order-products", salesPreOrderProductRoutes);

app.use("/api/customer/products", customerProductRoutes);
app.use("/api/customer/orders", customerOrderRoutes);
app.use("/api/customer/reviews", customerReviewRoutes);
app.use("/api/inquiries", inquiryRoutes);

app.use("/api/system", systemRoutes);
app.use("/api/superadmin", superadminRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/logistic", logisticRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/monitoring", monitoringRoutes);
app.use("/api/error-reports", errorReportRoutes);
app.use("/api/admin/error-reports", adminErrorReportRoutes);
app.use("/api/customer/account-deletion", customerAccountDeletionRoutes);
app.use("/api/admin/account-deletion-requests", adminAccountDeletionRoutes);
app.use("/api/staff-support", staffSupportRoutes);

app.get("/", (req, res) => {
  res.send("Mega Pacific Backend is running!");
});

app.use(globalErrorMiddleware);

const socketTrackingService = require("./services/socketTrackingService");
const { authenticateSocketConnection, authorizeSocketRoomJoin } = require("./services/socketAuthService");

io.use(authenticateSocketConnection);

// Send live Sales availability updates only to authenticated Socket.IO clients
const broadcastSalesPresenceToAuthenticatedClients = () => {
  const summary = socketTrackingService.getSalesPresenceSummary();
  for (const connectedSocket of io.sockets.sockets.values()) {
    if (connectedSocket.authUser?.id) {
      connectedSocket.emit("sales_presence_updated", summary);
    }
  }
};

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  if (socket.authUser?.id) {
    socketTrackingService.addUser(socket.id, socket.authUser);
    io.to("superadmin").emit("active_users_update", socketTrackingService.getActiveUsers());
    if (socket.authUser.role === "sales") {
      broadcastSalesPresenceToAuthenticatedClients();
    }
  }

  // Send immediate live Sales support availability snapshot only to authenticated clients
  if (socket.authUser?.id) {
    socket.emit("sales_presence_updated", socketTrackingService.getSalesPresenceSummary());
  }

  socket.on("join_room", async (room) => {
    try {
      const decision = await authorizeSocketRoomJoin(socket.authUser, room);
      if (!decision.allowed) {
        console.warn(`Rejected join_room "${room}" from socket ${socket.id}: ${decision.reason}`);
        socket.emit("room_join_denied", {
          room,
          message: decision.reason || "Unauthorized room access."
        });
        return;
      }

      const normalizedRoom = room.trim();
      socket.join(normalizedRoom);
      console.log(`Socket ${socket.id} joined room ${normalizedRoom}`);
    } catch (error) {
      console.error(`Socket join_room error for ${socket.id}:`, error);
      socket.emit("room_join_denied", {
        room,
        message: "Unable to authorize room access."
      });
    }
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
    const disconnectedRole = socketTrackingService.getUserRoleBySocketId(socket.id);
    const removedUserId = socketTrackingService.removeUser(socket.id);
    if (removedUserId) {
      io.to("superadmin").emit("active_users_update", socketTrackingService.getActiveUsers());
      if (disconnectedRole === "sales") {
        broadcastSalesPresenceToAuthenticatedClients();
      }
    }
  });
});

const { initDeliveryScheduler } = require("./services/deliveryScheduler");
const { syncOfficialRealPricesOnce } = require("./services/officialCatalogPriceSyncService");
initDeliveryScheduler();

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Network: http://0.0.0.0:${PORT}`);
  syncOfficialRealPricesOnce().catch((err) => {
    console.warn("Official catalog price sync warning:", err.message);
  });
});
