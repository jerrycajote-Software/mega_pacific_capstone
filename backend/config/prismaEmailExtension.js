const {
  encryptEmail,
  decryptEmail,
  hashEmail,
  isEncryptedEmail
} = require("../utils/emailPrivacy");

const EMAIL_MODEL_CONFIG = {
  User: {
    emailField: "email",
    hashField: "emailHash",
    skipHashIfDeletedPrefix: true
  },
  Order: {
    emailField: "customerEmail",
    hashField: "customerEmailHash"
  },
  ErrorReport: {
    emailField: "reporterEmail",
    hashField: "reporterEmailHash"
  },
  AccountDeletionRequest: {
    emailField: "customerEmail",
    hashField: "customerEmailHash"
  },
  StaffSupportThread: {
    emailField: "staffEmail",
    hashField: "staffEmailHash"
  }
};

const ALL_EMAIL_FIELDS = new Set([
  "email",
  "customerEmail",
  "reporterEmail",
  "staffEmail"
]);

const WRITE_OPERATIONS = new Set([
  "create",
  "createMany",
  "createManyAndReturn",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "upsert"
]);

// Extract exact email filter values so encrypted fields can be queried via their HMAC hash column
const extractHashableFilter = (filterValue) => {
  if (filterValue === null) return { type: "null" };
  if (typeof filterValue === "string") return { type: "single", value: filterValue };

  if (filterValue && typeof filterValue === "object" && !Array.isArray(filterValue)) {
    if (filterValue.equals === null) return { type: "null" };
    if (typeof filterValue.equals === "string") return { type: "single", value: filterValue.equals };
    if (Array.isArray(filterValue.in)) return { type: "in", values: filterValue.in };
  }

  return null;
};

// Recursively rewrite email equality filters in Prisma where clauses to use the indexed hash column
const rewriteEmailWhereClause = (where, config) => {
  if (!where || typeof where !== "object") return where;
  if (Array.isArray(where)) {
    return where.map((item) => rewriteEmailWhereClause(item, config));
  }

  const nextWhere = { ...where };

  for (const logicalKey of ["AND", "OR", "NOT"]) {
    if (nextWhere[logicalKey] !== undefined) {
      nextWhere[logicalKey] = rewriteEmailWhereClause(nextWhere[logicalKey], config);
    }
  }

  if (Object.prototype.hasOwnProperty.call(nextWhere, config.emailField)) {
    const extracted = extractHashableFilter(nextWhere[config.emailField]);
    if (extracted) {
      delete nextWhere[config.emailField];
      if (extracted.type === "null") {
        nextWhere[config.hashField] = null;
      } else if (extracted.type === "single") {
        nextWhere[config.hashField] = hashEmail(extracted.value);
      } else if (extracted.type === "in") {
        nextWhere[config.hashField] = {
          in: extracted.values.map((val) => hashEmail(val)).filter(Boolean)
        };
      }
    }
  }

  return nextWhere;
};

// Encrypt plaintext email fields and populate deterministic lookup hashes before database writes
const rewriteEmailWriteData = (data, config) => {
  if (!data || typeof data !== "object") return data;
  if (Array.isArray(data)) {
    return data.map((item) => rewriteEmailWriteData(item, config));
  }

  if (!Object.prototype.hasOwnProperty.call(data, config.emailField)) {
    return data;
  }

  const nextData = { ...data };
  const rawFieldValue = nextData[config.emailField];

  const applySingleValue = (rawString) => {
    if (rawString === null || rawString === undefined) {
      return { encrypted: rawString, hash: null };
    }
    const trimmed = String(rawString).trim();
    if (!trimmed) {
      return { encrypted: trimmed, hash: null };
    }
    const plainValue = isEncryptedEmail(trimmed) ? decryptEmail(trimmed) : trimmed;
    const isSoftDeletedArchive = Boolean(
      config.skipHashIfDeletedPrefix &&
      (nextData.status === "deleted" || /^deleted_\d+_\d+_/.test(String(plainValue)))
    );

    return {
      encrypted: encryptEmail(trimmed),
      hash: isSoftDeletedArchive ? null : hashEmail(plainValue)
    };
  };

  if (rawFieldValue && typeof rawFieldValue === "object" && Object.prototype.hasOwnProperty.call(rawFieldValue, "set")) {
    const resolved = applySingleValue(rawFieldValue.set);
    nextData[config.emailField] = { ...rawFieldValue, set: resolved.encrypted };
    nextData[config.hashField] = resolved.hash;
  } else {
    const resolved = applySingleValue(rawFieldValue);
    nextData[config.emailField] = resolved.encrypted;
    nextData[config.hashField] = resolved.hash;
  }

  return nextData;
};

// Recursively decrypt encrypted email fields on query results and nested relation objects
const decryptRecordEmails = (record) => {
  if (record === null || record === undefined || typeof record !== "object") {
    return record;
  }
  if (record instanceof Date || Buffer.isBuffer(record)) {
    return record;
  }
  if (Array.isArray(record)) {
    for (let i = 0; i < record.length; i += 1) {
      decryptRecordEmails(record[i]);
    }
    return record;
  }

  for (const [key, val] of Object.entries(record)) {
    if (ALL_EMAIL_FIELDS.has(key) && typeof val === "string" && isEncryptedEmail(val)) {
      record[key] = decryptEmail(val);
    } else if (val && typeof val === "object") {
      decryptRecordEmails(val);
    }
  }

  return record;
};

// Attach transparent email encryption, hash-based lookup rewriting, and result decryption to Prisma
const applyEmailEncryptionExtension = (basePrisma) => {
  return basePrisma.$extends({
    name: "emailEncryptionExtension",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const config = EMAIL_MODEL_CONFIG[model];
          let nextArgs = args;

          if (config && args && typeof args === "object") {
            nextArgs = { ...args };

            if (nextArgs.where) {
              nextArgs.where = rewriteEmailWhereClause(nextArgs.where, config);
            }

            if (WRITE_OPERATIONS.has(operation)) {
              if (nextArgs.data) {
                nextArgs.data = rewriteEmailWriteData(nextArgs.data, config);
              }
              if (nextArgs.create) {
                nextArgs.create = rewriteEmailWriteData(nextArgs.create, config);
              }
              if (nextArgs.update) {
                nextArgs.update = rewriteEmailWriteData(nextArgs.update, config);
              }
            }
          }

          const result = await query(nextArgs);
          return decryptRecordEmails(result);
        }
      }
    }
  });
};

module.exports = {
  EMAIL_MODEL_CONFIG,
  rewriteEmailWhereClause,
  rewriteEmailWriteData,
  decryptRecordEmails,
  applyEmailEncryptionExtension
};
