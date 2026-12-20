class SocketTrackingService {
  constructor() {
    
    this.activeUsers = new Map();
  }

  addUser(socketId, user) {
    if (!user || !user.id) return;

    if (!this.activeUsers.has(user.id)) {
      this.activeUsers.set(user.id, {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        },
        socketIds: new Set([socketId]),
        connectedAt: new Date()
      });
    } else {
      this.activeUsers.get(user.id).socketIds.add(socketId);
    }
  }

  removeUser(socketId) {
    let removedUserId = null;
    for (const [userId, data] of this.activeUsers.entries()) {
      if (data.socketIds.has(socketId)) {
        data.socketIds.delete(socketId);
        if (data.socketIds.size === 0) {
          this.activeUsers.delete(userId);
          removedUserId = userId;
        }
        break;
      }
    }
    return removedUserId;
  }

  getActiveUsers() {
    return Array.from(this.activeUsers.values()).map(data => ({
      ...data.user,
      sessionCount: data.socketIds.size,
      connectedAt: data.connectedAt
    }));
  }

  getUserRoleBySocketId(socketId) {
    for (const data of this.activeUsers.values()) {
      if (data.socketIds.has(socketId)) {
        return data.user?.role || null;
      }
    }
    return null;
  }

  // Compute live Sales consultant online presence from active Socket.IO connections
  getSalesPresenceSummary() {
    let onlineSalesCount = 0;
    for (const data of this.activeUsers.values()) {
      if (data.user?.role === "sales" && data.socketIds.size > 0) {
        onlineSalesCount += 1;
      }
    }
    return {
      isSalesOnline: onlineSalesCount > 0,
      onlineSalesCount
    };
  }
}

module.exports = new SocketTrackingService();
