const assert = require("assert");
const {
  isEncryptedEmail,
  encryptEmail,
  decryptEmail,
  hashEmail,
  maskEmail,
  maskEmailsInText
} = require("../utils/emailPrivacy");
const {
  EMAIL_MODEL_CONFIG,
  rewriteEmailWhereClause,
  rewriteEmailWriteData,
  decryptRecordEmails
} = require("../config/prismaEmailExtension");

function runEmailPrivacyUnitTests() {
  process.env.EMAIL_ENCRYPTION_KEY = process.env.EMAIL_ENCRYPTION_KEY || "unit-test-email-encryption-secret-key-2026";

  // Verify asterisk masking keeps only first and last local character before '@'
  assert.strictEqual(maskEmail("deguzmann174@gmail.com"), "d**********4@gmail.com");
  assert.strictEqual(maskEmail("ab@gmail.com"), "a*@gmail.com");
  assert.strictEqual(maskEmail("a@gmail.com"), "*@gmail.com");
  assert.strictEqual(maskEmail("deleted_12_1760000000_deguzmann174@gmail.com"), "d**********4@gmail.com");
  assert.strictEqual(
    maskEmailsInText("Recipient: deguzmann174@gmail.com failed to receive OTP"),
    "Recipient: d**********4@gmail.com failed to receive OTP"
  );

  // Verify AES-256-GCM encryption is reversible, non-deterministic, and idempotent
  const plain = "deguzmann174@gmail.com";
  const encryptedA = encryptEmail(plain);
  const encryptedB = encryptEmail(plain);
  assert.ok(isEncryptedEmail(encryptedA));
  assert.notStrictEqual(encryptedA, encryptedB);
  assert.strictEqual(encryptEmail(encryptedA), encryptedA);
  assert.strictEqual(decryptEmail(encryptedA), plain);
  assert.strictEqual(decryptEmail(plain), plain);

  // Verify HMAC lookup hashes are deterministic and case-insensitive
  assert.strictEqual(hashEmail("DeGuzmann174@Gmail.com "), hashEmail("deguzmann174@gmail.com"));
  assert.strictEqual(hashEmail(encryptedA), hashEmail(plain));

  // Verify Prisma query filter rewriting converts email filters to indexed hash filters
  const rewrittenWhere = rewriteEmailWhereClause(
    {
      OR: [
        { role: "customer" },
        { email: { equals: "DeGuzmann174@Gmail.com", mode: "insensitive" } }
      ]
    },
    EMAIL_MODEL_CONFIG.User
  );
  assert.strictEqual(rewrittenWhere.OR[1].email, undefined);
  assert.strictEqual(rewrittenWhere.OR[1].emailHash, hashEmail(plain));

  // Verify Prisma write rewriting encrypts active emails and clears hash for soft-deleted archives
  const activeWrite = rewriteEmailWriteData({ email: plain, role: "customer" }, EMAIL_MODEL_CONFIG.User);
  assert.ok(isEncryptedEmail(activeWrite.email));
  assert.strictEqual(activeWrite.emailHash, hashEmail(plain));

  const archivedWrite = rewriteEmailWriteData(
    { status: "deleted", email: `deleted_7_1760000000_${plain}` },
    EMAIL_MODEL_CONFIG.User
  );
  assert.ok(isEncryptedEmail(archivedWrite.email));
  assert.strictEqual(archivedWrite.emailHash, null);

  // Verify nested query results are decrypted recursively
  const nestedResult = decryptRecordEmails({
    id: 1,
    customerEmail: encryptEmail(plain),
    user: { id: 9, email: encryptEmail("staff@megapacific.com") }
  });
  assert.strictEqual(nestedResult.customerEmail, plain);
  assert.strictEqual(nestedResult.user.email, "staff@megapacific.com");

  console.log("PASS: All email privacy, encryption, hash rewriting, and terminal masking tests passed.");
}

runEmailPrivacyUnitTests();
