const STAFF_ORDER_ROLES = new Set([
  "sales",
  "logistic",
  "finance",
  "owner",
  "admin",
  "superadmin",
  "super_admin"
]);

const STAFF_INVENTORY_ROLES = new Set([
  "logistic",
  "sales",
  "owner",
  "admin",
  "superadmin",
  "super_admin"
]);

const STAFF_FINANCE_ROLES = new Set([
  "finance",
  "sales",
  "owner",
  "admin",
  "superadmin",
  "super_admin"
]);

// Emit an event strictly to authenticated sockets whose verified role is allowed
const emitToAuthenticatedRoles = (io, allowedRoles, eventName, payload) => {
  if (!io?.sockets?.sockets || !allowedRoles || !eventName) return;
  for (const connectedSocket of io.sockets.sockets.values()) {
    const role = connectedSocket?.authUser?.role;
    if (connectedSocket?.authUser?.id && role && allowedRoles.has(role)) {
      connectedSocket.emit(eventName, payload);
    }
  }
};

// Emit an order event once per socket only to the owning customer and allowed staff roles
const emitToOwnerAndRoles = (io, { ownerUserId, allowedRoles = new Set(), eventName, payload }) => {
  if (!io?.sockets?.sockets || !eventName) return;
  const parsedOwnerId = Number(ownerUserId);
  const hasOwner = Number.isInteger(parsedOwnerId) && parsedOwnerId > 0;

  for (const connectedSocket of io.sockets.sockets.values()) {
    const authUser = connectedSocket?.authUser;
    if (!authUser?.id) continue;

    const isOwner = hasOwner && Number(authUser.id) === parsedOwnerId;
    const isAllowedStaff = Boolean(authUser.role && allowedRoles.has(authUser.role));

    if (isOwner || isAllowedStaff) {
      connectedSocket.emit(eventName, payload);
    }
  }
};

module.exports = {
  STAFF_ORDER_ROLES,
  STAFF_INVENTORY_ROLES,
  STAFF_FINANCE_ROLES,
  emitToAuthenticatedRoles,
  emitToOwnerAndRoles
};
