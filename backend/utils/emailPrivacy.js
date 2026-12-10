const crypto = require("crypto");

const ENCRYPTED_PREFIX = "enc:v1:";
const SOFT_DELETED_PREFIX_REGEX = /^deleted_\d+_\d+_/;
const EMAIL_TEXT_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

let hasWarnedFallbackKey = false;

// Resolve the master secret used to derive separate AES encryption and HMAC lookup keys
const getMasterSecret = () => {
  const configuredKey = String(process.env.EMAIL_ENCRYPTION_KEY || "").trim();
  if (configuredKey) {
    return configuredKey;
  }

  const fallbackSecret = String(process.env.JWT_SECRET || "").trim();
  if (!fallbackSecret) {
    throw new Error("EMAIL_ENCRYPTION_KEY is not configured in the environment.");
  }

  if (!hasWarnedFallbackKey && process.env.NODE_ENV !== "test") {
    hasWarnedFallbackKey = true;
    console.warn("[EMAIL PRIVACY] EMAIL_ENCRYPTION_KEY is not set; deriving fallback key from JWT_SECRET.");
  }

  return fallbackSecret;
};

// Derive domain-separated 32-byte keys for reversible encryption and deterministic lookup hashing
const deriveEmailKeys = () => {
  const masterSecret = getMasterSecret();
  const encryptionKey = crypto
    .createHmac("sha256", masterSecret)
    .update("mega_pacific_email_aes_gcm_v1")
    .digest();
  const hmacKey = crypto
    .createHmac("sha256", masterSecret)
    .update("mega_pacific_email_lookup_hmac_v1")
    .digest();

  return { encryptionKey, hmacKey };
};

// Check whether a stored string already uses the AES-256-GCM encrypted envelope
const isEncryptedEmail = (value) => typeof value === "string" && value.startsWith(ENCRYPTED_PREFIX);

// Normalize an email address for deterministic hashing and comparison
const normalizeEmailForHash = (email) => String(email || "").trim().toLowerCase();

// Encrypt an email address with AES-256-GCM so it is unreadable at rest in the database
const encryptEmail = (plainEmail) => {
  if (plainEmail === null || plainEmail === undefined) return plainEmail;
  const trimmed = String(plainEmail).trim();
  if (!trimmed) return trimmed;
  if (isEncryptedEmail(trimmed)) return trimmed;

  const { encryptionKey } = deriveEmailKeys();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(trimmed, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${ENCRYPTED_PREFIX}${iv.toString("base64url")}:${authTag.toString("base64url")}:${encrypted.toString("base64url")}`;
};

// Decrypt an AES-256-GCM encrypted email address back to plaintext for authorized delivery and views
const decryptEmail = (storedValue) => {
  if (storedValue === null || storedValue === undefined) return storedValue;
  const text = String(storedValue);
  if (!isEncryptedEmail(text)) return storedValue;

  const payload = text.slice(ENCRYPTED_PREFIX.length);
  const parts = payload.split(":");
  if (parts.length !== 3) return storedValue;

  try {
    const [ivPart, authTagPart, cipherPart] = parts;
    const { encryptionKey } = deriveEmailKeys();
    const iv = Buffer.from(ivPart, "base64url");
    const authTag = Buffer.from(authTagPart, "base64url");
    const ciphertext = Buffer.from(cipherPart, "base64url");

    const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString("utf8");
  } catch (error) {
    console.warn("[EMAIL PRIVACY] Failed to decrypt stored email value:", error.message);
    return storedValue;
  }
};

// Compute a deterministic HMAC-SHA256 hash so encrypted emails remain searchable and unique
const hashEmail = (email) => {
  if (email === null || email === undefined) return null;
  const plain = isEncryptedEmail(email) ? decryptEmail(email) : email;
  const normalized = normalizeEmailForHash(plain);
  if (!normalized) return null;

  const { hmacKey } = deriveEmailKeys();
  return crypto.createHmac("sha256", hmacKey).update(normalized).digest("hex");
};

// Mask an email address keeping only the first and last character before '@' (ex. d**********4@gmail.com)
const maskEmail = (email) => {
  if (email === null || email === undefined) return "";
  const plain = String(decryptEmail(email) || "").trim();
  if (!plain) return "";

  const cleanEmail = plain.replace(SOFT_DELETED_PREFIX_REGEX, "");
  const atIndex = cleanEmail.indexOf("@");
  if (atIndex === -1) {
    if (cleanEmail.length <= 2) return "*".repeat(cleanEmail.length);
    return `${cleanEmail[0]}${"*".repeat(cleanEmail.length - 2)}${cleanEmail[cleanEmail.length - 1]}`;
  }

  const localPart = cleanEmail.slice(0, atIndex);
  const domainPart = cleanEmail.slice(atIndex);

  if (localPart.length <= 1) {
    return `*${domainPart}`;
  }
  if (localPart.length === 2) {
    return `${localPart[0]}*${domainPart}`;
  }

  return `${localPart[0]}${"*".repeat(localPart.length - 2)}${localPart[localPart.length - 1]}${domainPart}`;
};

// Replace any email addresses embedded inside freeform terminal log text with masked versions
const maskEmailsInText = (text) => {
  if (text === null || text === undefined) return text;
  const str = String(text);
  if (!str.includes("@")) return str;
  return str.replace(EMAIL_TEXT_REGEX, (match) => maskEmail(match));
};

module.exports = {
  ENCRYPTED_PREFIX,
  isEncryptedEmail,
  encryptEmail,
  decryptEmail,
  hashEmail,
  maskEmail,
  maskEmailsInText
};
