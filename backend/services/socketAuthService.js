const jwt = require("jsonwebtoken");
const prisma = require("../config/db");

const STAFF_ROLES_WITH_SESSIONS = new Set([
  "admin",
  "sales",
  "owner",
  "finance",
  "logistic",
  "superadmin",
  "super_admin"
]);

const ADMIN_OR_SUPERADMIN_ROLES = new Set(["admin", "superadmin", "super_admin"]);
const SUPERADMIN_ROLES = new Set(["superadmin", "super_admin"]);

const extractSocketToken = (socket) => {
  const authToken = socket?.handshake?.auth?.token;
  if (typeof authToken === "string" && authToken.trim()) {
    return authToken.trim();
  }

  const authHeader = socket?.handshake?.headers?.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const headerToken = authHeader.slice(7).trim();
    if (headerToken) return headerToken;
  }

  return null;
};

const resolveProfileName = (user) => {
  if (!user) return "User";
  const profileByRole = {
    customer: user.customerProfile,
    admin: user.adminProfile,
    superadmin: user.superAdminProfile,
    super_admin: user.superAdminProfile,
    owner: user.ownerProfile,
    sales: user.salesProfile,
    logistic: user.logisticProfile,
    finance: user.financeProfile
  };

  const matchedProfile = profileByRole[user.role];
  if (matchedProfile?.name) return matchedProfile.name;
  return user.email ? user.email.split("@")[0] : "User";
};

// Verify the client's JWT during the Socket.IO handshake and attach the verified user to socket.authUser
const authenticateSocketConnection = async (socket, next) => {
  socket.authUser = null;

  try {
    const token = extractSocketToken(socket);
    const jwtSecret = process.env.JWT_SECRET;
    if (!token || !jwtSecret || token === "null" || token === "undefined" || token.split(".").length !== 3) {
      return next();
    }

    const decoded = jwt.verify(token, jwtSecret);
    if (!decoded?.userId) {
      return next();
    }

    const user = await prisma.user.findUnique({
      where: { id: Number(decoded.userId) },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        customerProfile: { select: { name: true } },
        adminProfile: { select: { name: true } },
        superAdminProfile: { select: { name: true } },
        ownerProfile: { select: { name: true } },
        salesProfile: { select: { name: true } },
        logisticProfile: { select: { name: true } },
        financeProfile: { select: { name: true } }
      }
    });

    if (!user || user.status === "suspended" || user.status === "deleted") {
      return next();
    }

    if (STAFF_ROLES_WITH_SESSIONS.has(user.role) && decoded.sessionToken) {
      const session = await prisma.userSession.findUnique({
        where: { sessionToken: decoded.sessionToken },
        select: { isActive: true, userId: true }
      });

      if (!session || !session.isActive || Number(session.userId) !== Number(user.id)) {
        return next();
      }
    }

    socket.authUser = {
      id: user.id,
      role: user.role,
      email: user.email,
      name: resolveProfileName(user)
    };
  } catch {
    // Keep socket connected as unauthenticated guest so public catalog/status broadcasts still work
    socket.authUser = null;
  }

  return next();
};

// Decide whether a verified Socket.IO user is allowed to join a requested room
const authorizeSocketRoomJoin = async (authUser, room) => {
  if (!authUser?.id) {
    return { allowed: false, reason: "Authentication is required to join private rooms." };
  }

  if (typeof room !== "string" || !room.trim()) {
    return { allowed: false, reason: "A valid room name is required." };
  }

  const normalizedRoom = room.trim();

  const userRoomMatch = /^user_(\d+)$/.exec(normalizedRoom);
  if (userRoomMatch) {
    if (Number(userRoomMatch[1]) === Number(authUser.id)) {
      return { allowed: true };
    }
    return { allowed: false, reason: "You can only join your own user notification room." };
  }

  if (normalizedRoom === "admin") {
    return ADMIN_OR_SUPERADMIN_ROLES.has(authUser.role)
      ? { allowed: true }
      : { allowed: false, reason: "Admin role is required to join the admin room." };
  }

  if (normalizedRoom === "superadmin") {
    return SUPERADMIN_ROLES.has(authUser.role)
      ? { allowed: true }
      : { allowed: false, reason: "Super Admin role is required to join the superadmin room." };
  }

  if (normalizedRoom === "sales" || normalizedRoom === "saless") {
    return authUser.role === "sales"
      ? { allowed: true }
      : { allowed: false, reason: "Sales role is required to join the sales room." };
  }

  if (normalizedRoom === "finance") {
    return authUser.role === "finance"
      ? { allowed: true }
      : { allowed: false, reason: "Finance role is required to join the finance room." };
  }

  if (normalizedRoom === "logistic") {
    return authUser.role === "logistic"
      ? { allowed: true }
      : { allowed: false, reason: "Logistics role is required to join the logistic room." };
  }

  if (normalizedRoom === "owner") {
    return authUser.role === "owner"
      ? { allowed: true }
      : { allowed: false, reason: "Owner role is required to join the owner room." };
  }

  const inquiryMatch = /^inquiry_(\d+)$/.exec(normalizedRoom);
  if (inquiryMatch) {
    if (authUser.role === "sales") {
      return { allowed: true };
    }

    const inquiryId = Number(inquiryMatch[1]);
    const inquiry = await prisma.inquiry.findUnique({
      where: { id: inquiryId },
      select: { customerId: true }
    });

    if (inquiry && Number(inquiry.customerId) === Number(authUser.id)) {
      return { allowed: true };
    }
    return { allowed: false, reason: "You are not authorized to join this support inquiry room." };
  }

  const supportThreadMatch = /^staff_support_thread_(\d+)$/.exec(normalizedRoom);
  if (supportThreadMatch) {
    if (ADMIN_OR_SUPERADMIN_ROLES.has(authUser.role)) {
      return { allowed: true };
    }

    const threadId = Number(supportThreadMatch[1]);
    const thread = await prisma.staffSupportThread.findUnique({
      where: { id: threadId },
      select: { staffId: true }
    });

    if (thread && Number(thread.staffId) === Number(authUser.id)) {
      return { allowed: true };
    }
    return { allowed: false, reason: "You are not authorized to join this staff support thread." };
  }

  return { allowed: false, reason: "Unauthorized room." };
};

module.exports = {
  authenticateSocketConnection,
  authorizeSocketRoomJoin
};
