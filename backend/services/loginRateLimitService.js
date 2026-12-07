// Enforces a per-email and IP login attempt limit (max 5 failed attempts)
// and applies a 10-minute cooldown wait when the limit is reached.

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_LOCKOUT_DURATION_MS = 10 * 60 * 1000;
const MAX_TRACKED_ENTRIES = 1000;

// In-memory store keyed by normalized email and client IP address
const failedLoginAttempts = new Map();

// Normalize client IP addresses so IPv4-mapped IPv6 addresses match consistently
const extractClientIp = (req) => {
  const forwarded = req?.headers?.["x-forwarded-for"];
  const rawIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === "string" && forwarded.trim()
      ? forwarded.split(",")[0].trim()
      : req?.ip || req?.socket?.remoteAddress || "unknown";

  return String(rawIp || "unknown").trim().replace(/^::ffff:/, "");
};

// Build a normalized composite key combining email and client IP address
const buildAttemptKey = (email, ipAddress) => {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const normalizedIp = String(ipAddress || "unknown").trim();
  if (!normalizedEmail) return "";
  return `${normalizedEmail}|${normalizedIp}`;
};

// Format remaining cooldown seconds into plain, easy-to-read English text
const formatWaitDuration = (remainingSeconds) => {
  const safeSeconds = Math.max(1, Math.ceil(remainingSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  if (minutes > 0 && seconds > 0) {
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"} and ${seconds} ${seconds === 1 ? "second" : "seconds"}`;
  }
  if (minutes > 0) {
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  }
  return `${seconds} ${seconds === 1 ? "second" : "seconds"}`;
};

// Build a clear cooldown message when a user is temporarily locked out
const buildLockoutMessage = (remainingSeconds, isInitialTrigger = false) => {
  const waitText = formatWaitDuration(remainingSeconds);
  if (isInitialTrigger) {
    return `You have entered the wrong password ${MAX_FAILED_LOGIN_ATTEMPTS} times. Please wait ${waitText} before trying to sign in again.`;
  }
  return `Too many failed sign-in attempts. Please wait ${waitText} before trying again.`;
};

// Remove expired records periodically so unused keys do not accumulate in memory
const pruneExpiredRecords = (now) => {
  if (failedLoginAttempts.size < MAX_TRACKED_ENTRIES) return;

  for (const [key, record] of failedLoginAttempts.entries()) {
    const isLocked = Boolean(record.lockedUntil && now < record.lockedUntil);
    const isWindowActive = Boolean(record.lastFailedAt && now - record.lastFailedAt < LOGIN_ATTEMPT_WINDOW_MS);

    if (!isLocked && !isWindowActive) {
      failedLoginAttempts.delete(key);
    }
  }
};

// Fetch an active tracking record and automatically reset expired lockouts or stale windows
const getActiveAttemptRecord = (key, now) => {
  const existing = failedLoginAttempts.get(key);
  if (!existing) {
    return null;
  }

  if (existing.lockedUntil && now >= existing.lockedUntil) {
    failedLoginAttempts.delete(key);
    return null;
  }

  if (!existing.lockedUntil && now - existing.lastFailedAt >= LOGIN_ATTEMPT_WINDOW_MS) {
    failedLoginAttempts.delete(key);
    return null;
  }

  return existing;
};

// Check whether an email and IP pair is currently inside a 10-minute login cooldown
const checkLoginAttemptPolicy = (email, ipAddress, now = Date.now()) => {
  const key = buildAttemptKey(email, ipAddress);
  if (!key) {
    return {
      allowed: true,
      locked: false,
      failedAttempts: 0,
      remainingAttempts: MAX_FAILED_LOGIN_ATTEMPTS
    };
  }

  pruneExpiredRecords(now);
  const record = getActiveAttemptRecord(key, now);

  if (record?.lockedUntil && now < record.lockedUntil) {
    const remainingSeconds = Math.max(1, Math.ceil((record.lockedUntil - now) / 1000));
    return {
      allowed: false,
      locked: true,
      failedAttempts: record.failedCount,
      remainingAttempts: 0,
      remainingSeconds,
      lockedUntil: record.lockedUntil,
      message: buildLockoutMessage(remainingSeconds, false)
    };
  }

  const failedAttempts = record ? record.failedCount : 0;
  return {
    allowed: true,
    locked: false,
    failedAttempts,
    remainingAttempts: Math.max(0, MAX_FAILED_LOGIN_ATTEMPTS - failedAttempts)
  };
};

// Record a failed sign-in attempt and lock immediately on the 5th failure for 10 minutes
const recordFailedLoginAttempt = (email, ipAddress, now = Date.now()) => {
  const key = buildAttemptKey(email, ipAddress);
  if (!key) {
    return {
      locked: false,
      failedAttempts: 0,
      remainingAttempts: MAX_FAILED_LOGIN_ATTEMPTS,
      message: "Invalid email or password."
    };
  }

  pruneExpiredRecords(now);
  let record = getActiveAttemptRecord(key, now);

  if (!record) {
    record = {
      failedCount: 0,
      lastFailedAt: now,
      lockedUntil: null
    };
  }

  if (record.lockedUntil && now < record.lockedUntil) {
    const remainingSeconds = Math.max(1, Math.ceil((record.lockedUntil - now) / 1000));
    return {
      locked: true,
      failedAttempts: record.failedCount,
      remainingAttempts: 0,
      remainingSeconds,
      lockedUntil: record.lockedUntil,
      message: buildLockoutMessage(remainingSeconds, false)
    };
  }

  record.failedCount += 1;
  record.lastFailedAt = now;

  if (record.failedCount >= MAX_FAILED_LOGIN_ATTEMPTS) {
    record.lockedUntil = now + LOGIN_LOCKOUT_DURATION_MS;
    failedLoginAttempts.set(key, record);

    const remainingSeconds = Math.ceil(LOGIN_LOCKOUT_DURATION_MS / 1000);
    console.warn(
      `[LOGIN RATE LIMIT] Locked sign-in for "${key}" for 10 minutes after ${record.failedCount} failed attempts.`
    );

    return {
      locked: true,
      failedAttempts: record.failedCount,
      remainingAttempts: 0,
      remainingSeconds,
      lockedUntil: record.lockedUntil,
      message: buildLockoutMessage(remainingSeconds, true)
    };
  }

  failedLoginAttempts.set(key, record);
  const remainingAttempts = MAX_FAILED_LOGIN_ATTEMPTS - record.failedCount;
  const attemptWord = remainingAttempts === 1 ? "attempt" : "attempts";

  return {
    locked: false,
    failedAttempts: record.failedCount,
    remainingAttempts,
    message: `Invalid email or password. You have ${remainingAttempts} ${attemptWord} left before a 10-minute wait is required.`
  };
};

// Clear failed attempt history after a valid password verification
const clearFailedLoginAttempts = (email, ipAddress) => {
  const key = buildAttemptKey(email, ipAddress);
  if (key) {
    failedLoginAttempts.delete(key);
  }
};

// Build a standardized HTTP 429 response body for locked-out login attempts
const buildLoginLockoutErrorResponse = (policyResult) => ({
  success: false,
  error: policyResult.message,
  message: policyResult.message,
  code: "LOGIN_ATTEMPT_LIMIT_REACHED",
  retryAfterSeconds: policyResult.remainingSeconds,
  lockedUntil: policyResult.lockedUntil ? new Date(policyResult.lockedUntil).toISOString() : null
});

module.exports = {
  MAX_FAILED_LOGIN_ATTEMPTS,
  LOGIN_ATTEMPT_WINDOW_MS,
  LOGIN_LOCKOUT_DURATION_MS,
  extractClientIp,
  checkLoginAttemptPolicy,
  recordFailedLoginAttempt,
  clearFailedLoginAttempts,
  buildLoginLockoutErrorResponse
};
