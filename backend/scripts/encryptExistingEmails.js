require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const { Pool } = require("pg");
const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("../generated/prisma");
const { parse } = require("pg-connection-string");
const {
  encryptEmail,
  decryptEmail,
  hashEmail,
  isEncryptedEmail
} = require("../utils/emailPrivacy");

// Build a raw Prisma client without the read-decryption extension so we can inspect raw DB values
const createRawPrismaClient = () => {
  const config = parse(process.env.DATABASE_URL);
  config.password = String(config.password);
  config.max = 5;
  const pool = new Pool(config);
  const adapter = new PrismaPg(pool);
  return { prisma: new PrismaClient({ adapter }), pool };
};

// Encrypt plaintext emails and populate lookup hashes across a table inside a transaction
const backfillTableEmails = async (tx, { delegateName, emailField, hashField, isUserTable = false }) => {
  const selectFields = {
    id: true,
    [emailField]: true,
    [hashField]: true,
    ...(isUserTable ? { status: true } : {})
  };

  const rows = await tx[delegateName].findMany({ select: selectFields });
  let updatedCount = 0;

  for (const row of rows) {
    const rawValue = row[emailField];
    if (!rawValue) continue;

    const alreadyEncrypted = isEncryptedEmail(rawValue);
    const plainValue = alreadyEncrypted ? decryptEmail(rawValue) : String(rawValue).trim();
    const isSoftDeleted = Boolean(
      isUserTable && (row.status === "deleted" || /^deleted_\d+_\d+_/.test(String(plainValue)))
    );

    const targetEncrypted = alreadyEncrypted ? rawValue : encryptEmail(plainValue);
    const targetHash = isSoftDeleted ? null : hashEmail(plainValue);

    const needsEmailUpdate = targetEncrypted !== rawValue;
    const needsHashUpdate = row[hashField] !== targetHash;

    if (needsEmailUpdate || needsHashUpdate) {
      await tx[delegateName].update({
        where: { id: row.id },
        data: {
          [emailField]: targetEncrypted,
          [hashField]: targetHash
        }
      });
      updatedCount += 1;
    }
  }

  return { total: rows.length, updated: updatedCount };
};

async function runEmailEncryptionBackfill() {
  const { prisma, pool } = createRawPrismaClient();

  try {
    console.log("Starting idempotent email encryption backfill...");

    const summary = await prisma.$transaction(async (tx) => {
      const users = await backfillTableEmails(tx, {
        delegateName: "user",
        emailField: "email",
        hashField: "emailHash",
        isUserTable: true
      });
      const orders = await backfillTableEmails(tx, {
        delegateName: "order",
        emailField: "customerEmail",
        hashField: "customerEmailHash"
      });
      const errorReports = await backfillTableEmails(tx, {
        delegateName: "errorReport",
        emailField: "reporterEmail",
        hashField: "reporterEmailHash"
      });
      const deletionRequests = await backfillTableEmails(tx, {
        delegateName: "accountDeletionRequest",
        emailField: "customerEmail",
        hashField: "customerEmailHash"
      });
      const supportThreads = await backfillTableEmails(tx, {
        delegateName: "staffSupportThread",
        emailField: "staffEmail",
        hashField: "staffEmailHash"
      });

      return { users, orders, errorReports, deletionRequests, supportThreads };
    });

    console.log("Email encryption backfill completed:", JSON.stringify(summary));
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

runEmailEncryptionBackfill().catch((error) => {
  console.error("Email encryption backfill failed:", error);
  process.exit(1);
});
