const assert = require("assert");
const bcrypt = require("bcryptjs");
const prisma = require("../config/db");
const { login } = require("../controllers/authController");
const {
  checkLoginAttemptPolicy,
  clearFailedLoginAttempts
} = require("../services/loginRateLimitService");

// Create a mock Express response object that captures status codes, headers, and JSON payloads
function createMockResponse() {
  return {
    statusCode: null,
    headers: {},
    body: null,
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
}

// Create a mock Express request object for login tests
function createMockLoginRequest(email, password, ipAddress = "127.0.0.1") {
  return {
    body: { email, password },
    ip: ipAddress,
    headers: {}
  };
}

async function runLoginMissingAndDeletedAccountTests() {
  console.log("Running Login Missing & Deleted Account Tests...");

  const originalUserFindFirst = prisma.user.findFirst;
  const originalUserFindMany = prisma.user.findMany;
  const originalDeletionFindFirst = prisma.accountDeletionRequest.findFirst;

  const clientIp = "10.10.10.25";
  // Use dot-separated Gmail usernames because Gmail disallows underscores
  const unregisteredEmail = "never.registered.customer@gmail.com";
  const deletedEmail = "deleted.customer.account@gmail.com";
  const archivedOnlyEmail = "archived.only.customer@gmail.com";
  const activeEmail = "active.customer.account@gmail.com";
  const activePasswordHash = await bcrypt.hash("CorrectPassword123!", 10);

  try {
    // Case 1: Unregistered Gmail returns 404 and never counts failed login attempts
    prisma.user.findFirst = async () => null;
    prisma.accountDeletionRequest.findFirst = async () => null;
    prisma.user.findMany = async () => [];

    for (let attempt = 1; attempt <= 6; attempt += 1) {
      const res = createMockResponse();
      await login(createMockLoginRequest(unregisteredEmail, "AnyPassword123!", clientIp), res);
      assert.strictEqual(res.statusCode, 404);
      assert.strictEqual(res.body.code, "ACCOUNT_NOT_FOUND");
      assert.strictEqual(res.body.remainingAttempts, undefined);
    }

    const unregisteredPolicy = checkLoginAttemptPolicy(unregisteredEmail, clientIp);
    assert.strictEqual(unregisteredPolicy.failedAttempts, 0);
    assert.strictEqual(unregisteredPolicy.locked, false);
    console.log("PASS: Unregistered Gmail returns 404 and does not count login attempts.");

    // Case 2: Deleted customer (approved deletion request) returns 403 and never counts attempts
    prisma.user.findFirst = async () => null;
    prisma.accountDeletionRequest.findFirst = async () => ({ id: 99 });
    prisma.user.findMany = async () => [];

    for (let attempt = 1; attempt <= 6; attempt += 1) {
      const res = createMockResponse();
      await login(createMockLoginRequest(deletedEmail, "AnyPassword123!", clientIp), res);
      assert.strictEqual(res.statusCode, 403);
      assert.strictEqual(res.body.code, "ACCOUNT_DELETED");
      assert.strictEqual(res.body.remainingAttempts, undefined);
    }

    const deletedPolicy = checkLoginAttemptPolicy(deletedEmail, clientIp);
    assert.strictEqual(deletedPolicy.failedAttempts, 0);
    assert.strictEqual(deletedPolicy.locked, false);
    console.log("PASS: Approved deleted account returns 403 and does not count login attempts.");

    // Case 3: Archived soft-deleted user row without a deletion request returns 403 and never counts attempts
    prisma.user.findFirst = async () => null;
    prisma.accountDeletionRequest.findFirst = async () => null;
    prisma.user.findMany = async () => [
      { email: `deleted_42_1760000000000_${archivedOnlyEmail}` }
    ];

    const archivedRes = createMockResponse();
    await login(createMockLoginRequest(archivedOnlyEmail, "AnyPassword123!", clientIp), archivedRes);
    assert.strictEqual(archivedRes.statusCode, 403);
    assert.strictEqual(archivedRes.body.code, "ACCOUNT_DELETED");
    assert.strictEqual(checkLoginAttemptPolicy(archivedOnlyEmail, clientIp).failedAttempts, 0);
    console.log("PASS: Archived soft-deleted email fallback returns 403 without counting attempts.");

    // Case 4: Existing user row with status = "deleted" returns 403 without counting attempts
    prisma.user.findFirst = async () => ({
      id: 77,
      email: deletedEmail,
      password: activePasswordHash,
      role: "customer",
      status: "deleted"
    });

    const directDeletedRes = createMockResponse();
    await login(createMockLoginRequest(deletedEmail, "WrongPassword!", clientIp), directDeletedRes);
    assert.strictEqual(directDeletedRes.statusCode, 403);
    assert.strictEqual(directDeletedRes.body.code, "ACCOUNT_DELETED");
    assert.strictEqual(checkLoginAttemptPolicy(deletedEmail, clientIp).failedAttempts, 0);
    console.log("PASS: Direct deleted user row returns 403 without counting attempts.");

    // Case 5: Existing active user with wrong password counts attempts and locks on the 5th failure
    clearFailedLoginAttempts(activeEmail, clientIp);
    prisma.user.findFirst = async () => ({
      id: 88,
      email: activeEmail,
      password: activePasswordHash,
      role: "customer",
      status: "active"
    });

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const res = createMockResponse();
      await login(createMockLoginRequest(activeEmail, "WrongPassword!", clientIp), res);
      assert.strictEqual(res.statusCode, 401);
      assert.strictEqual(res.body.remainingAttempts, 5 - attempt);
      assert.ok(res.body.error.startsWith("Incorrect password."));
    }

    const fifthRes = createMockResponse();
    await login(createMockLoginRequest(activeEmail, "WrongPassword!", clientIp), fifthRes);
    assert.strictEqual(fifthRes.statusCode, 429);
    assert.strictEqual(fifthRes.body.code, "LOGIN_ATTEMPT_LIMIT_REACHED");
    console.log("PASS: Active account wrong passwords still count up to 5 attempts and trigger 10-minute cooldown.");
  } finally {
    prisma.user.findFirst = originalUserFindFirst;
    prisma.user.findMany = originalUserFindMany;
    prisma.accountDeletionRequest.findFirst = originalDeletionFindFirst;
    clearFailedLoginAttempts(unregisteredEmail, clientIp);
    clearFailedLoginAttempts(deletedEmail, clientIp);
    clearFailedLoginAttempts(archivedOnlyEmail, clientIp);
    clearFailedLoginAttempts(activeEmail, clientIp);
  }
}

runLoginMissingAndDeletedAccountTests()
  .then(() => {
    console.log("All login missing & deleted account checks passed.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Test failed:", error);
    process.exit(1);
  });
