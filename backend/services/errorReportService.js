const prisma = require("../config/db");
const { generateTraceId } = require("../utils/terminalLogger");
const { hashEmail } = require("../utils/emailPrivacy");

const ALLOWED_PORTALS = new Set(["customer", "sales", "finance", "logistic", "owner", "admin", "superadmin", "guest"]);
const ALLOWED_SOURCES = new Set(["frontend_crash", "frontend_runtime", "api_error", "backend_error", "user_reported"]);
const ALLOWED_STATUSES = new Set(["open", "investigating", "resolved"]);

// Deduplicate identical automated frontend telemetry logs within 5 seconds to prevent terminal flooding
const recentClientTraceMap = new Map();
const DEDUPE_WINDOW_MS = 5000;

// Limit public error report submissions per IP to reduce spam while allowing normal crash reports
const errorReportSubmissionMap = new Map();
const ERROR_REPORT_WINDOW_MS = 10 * 60 * 1000;
const MAX_ERROR_REPORTS_PER_WINDOW = 10;
const MAX_RATE_LIMIT_ENTRIES = 1000;

const checkErrorReportRateLimit = (ipAddress, now = Date.now()) => {
  const key = String(ipAddress || "unknown").trim();

  if (errorReportSubmissionMap.size >= MAX_RATE_LIMIT_ENTRIES) {
    for (const [entryKey, timestamps] of errorReportSubmissionMap.entries()) {
      const recent = timestamps.filter((ts) => now - ts < ERROR_REPORT_WINDOW_MS);
      if (recent.length === 0) errorReportSubmissionMap.delete(entryKey);
      else errorReportSubmissionMap.set(entryKey, recent);
    }
  }

  const existing = errorReportSubmissionMap.get(key) || [];
  const activeTimestamps = existing.filter((ts) => now - ts < ERROR_REPORT_WINDOW_MS);

  if (activeTimestamps.length >= MAX_ERROR_REPORTS_PER_WINDOW) {
    const oldestActive = activeTimestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((ERROR_REPORT_WINDOW_MS - (now - oldestActive)) / 1000));
    errorReportSubmissionMap.set(key, activeTimestamps);
    return { allowed: false, retryAfterSeconds };
  }

  activeTimestamps.push(now);
  errorReportSubmissionMap.set(key, activeTimestamps);
  return { allowed: true, retryAfterSeconds: 0 };
};

const shouldLogClientTelemetry = (dedupeKey) => {
  const now = Date.now();
  const lastSeen = recentClientTraceMap.get(dedupeKey);
  if (lastSeen && now - lastSeen < DEDUPE_WINDOW_MS) {
    return false;
  }
  recentClientTraceMap.set(dedupeKey, now);

  if (recentClientTraceMap.size > 200) {
    for (const [key, timestamp] of recentClientTraceMap.entries()) {
      if (now - timestamp > DEDUPE_WINDOW_MS) {
        recentClientTraceMap.delete(key);
      }
    }
  }
  return true;
};

const clipText = (value, maxLength) => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text) return null;
  return text.length > maxLength ? text.slice(0, maxLength) : text;
};

const normalizePortal = (portal, pageUrl = "", role = "") => {
  const lowerPortal = String(portal || "").toLowerCase().trim();
  if (ALLOWED_PORTALS.has(lowerPortal)) return lowerPortal;

  const lowerUrl = String(pageUrl || "").toLowerCase();
  if (lowerUrl.includes("/sales")) return "sales";
  if (lowerUrl.includes("/finance")) return "finance";
  if (lowerUrl.includes("/logistic")) return "logistic";
  if (lowerUrl.includes("/owner")) return "owner";
  if (lowerUrl.includes("/admin")) return "admin";
  if (lowerUrl.includes("/superadmin")) return "superadmin";

  const lowerRole = String(role || "").toLowerCase().trim();
  if (ALLOWED_PORTALS.has(lowerRole)) return lowerRole;
  return "customer";
};

// Look up the user's profile name when submitting an authenticated error report
const resolveReporterProfile = async (userId) => {
  if (!userId) return null;
  const userRecord = await prisma.user.findUnique({
    where: { id: Number(userId) },
    select: {
      id: true,
      email: true,
      role: true,
      customerProfile: { select: { name: true } },
      salesProfile: { select: { name: true } },
      financeProfile: { select: { name: true } },
      logisticProfile: { select: { name: true } },
      ownerProfile: { select: { name: true } },
      adminProfile: { select: { name: true } },
      superAdminProfile: { select: { name: true } }
    }
  });
  if (!userRecord) return null;

  const name =
    userRecord.customerProfile?.name ||
    userRecord.salesProfile?.name ||
    userRecord.financeProfile?.name ||
    userRecord.logisticProfile?.name ||
    userRecord.ownerProfile?.name ||
    userRecord.adminProfile?.name ||
    userRecord.superAdminProfile?.name ||
    null;

  return {
    id: userRecord.id,
    email: userRecord.email,
    role: userRecord.role,
    name
  };
};

// Save a new error report from any end user into PostgreSQL
const createErrorReport = async (payload, authUser = null) => {
  const resolvedUser = authUser?.userId ? await resolveReporterProfile(authUser.userId) : null;
  const role = clipText(resolvedUser?.role || payload.reporterRole || "guest", 40) || "guest";
  const pageUrl = clipText(payload.pageUrl || "/", 500) || "/";
  const portal = normalizePortal(payload.portal, pageUrl, role);
  const rawSource = String(payload.source || "frontend_runtime").toLowerCase().trim();
  const source = ALLOWED_SOURCES.has(rawSource) ? rawSource : "frontend_runtime";
  const traceId = clipText(payload.traceId, 64) || generateTraceId("ERR");

  const parsedStatus =
    payload.httpStatus !== undefined && payload.httpStatus !== null && !Number.isNaN(Number(payload.httpStatus))
      ? Number(payload.httpStatus)
      : null;

  return prisma.errorReport.create({
    data: {
      traceId,
      userId: resolvedUser?.id || null,
      reporterName: clipText(resolvedUser?.name || payload.reporterName, 120),
      reporterEmail: clipText(resolvedUser?.email || payload.reporterEmail, 160),
      reporterRole: role,
      portal,
      source,
      pageUrl,
      apiEndpoint: clipText(payload.apiEndpoint, 300),
      httpStatus: parsedStatus,
      errorMessage: clipText(payload.errorMessage || "Unexpected application error", 1000) || "Unexpected application error",
      stackTrace: clipText(payload.stackTrace, 8000),
      componentStack: clipText(payload.componentStack, 4000),
      userDescription: clipText(payload.userDescription, 1500),
      browserInfo: clipText(payload.browserInfo, 400),
      status: "open"
    }
  });
};

// Fetch filtered error reports plus live summary KPI counts for the Admin portal
const listErrorReports = async ({ status, portal, source, search } = {}) => {
  const where = {};

  if (status && status !== "all" && ALLOWED_STATUSES.has(status.toLowerCase())) {
    where.status = status.toLowerCase();
  }
  if (portal && portal !== "all" && ALLOWED_PORTALS.has(portal.toLowerCase())) {
    where.portal = portal.toLowerCase();
  }
  if (source && source !== "all" && ALLOWED_SOURCES.has(source.toLowerCase())) {
    where.source = source.toLowerCase();
  }
  const keyword = typeof search === "string" ? search.trim() : "";
  const keywordLower = keyword.toLowerCase();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [candidateReports, openCount, investigatingCount, resolvedCount, todayCount] = await Promise.all([
    prisma.errorReport.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: keyword ? 500 : 200
    }),
    prisma.errorReport.count({ where: { status: "open" } }),
    prisma.errorReport.count({ where: { status: "investigating" } }),
    prisma.errorReport.count({ where: { status: "resolved" } }),
    prisma.errorReport.count({ where: { createdAt: { gte: startOfToday } } })
  ]);

  // Filter search keywords after Prisma decrypts reporterEmail so partial email searches continue working
  const reports = keyword
    ? candidateReports
        .filter((item) => {
          const haystacks = [
            item.traceId,
            item.errorMessage,
            item.userDescription,
            item.reporterName,
            item.reporterEmail,
            item.pageUrl,
            item.apiEndpoint
          ];
          return haystacks.some((val) => val && String(val).toLowerCase().includes(keywordLower)) ||
            (keyword.includes("@") && item.reporterEmailHash === hashEmail(keyword));
        })
        .slice(0, 200)
    : candidateReports;

  return {
    reports,
    summary: {
      total: openCount + investigatingCount + resolvedCount,
      open: openCount,
      investigating: investigatingCount,
      resolved: resolvedCount,
      todayCount
    }
  };
};

// Retrieve a single error report with full diagnostics for Admin inspection
const getErrorReportById = async (reportId) => {
  return prisma.errorReport.findUnique({
    where: { id: Number(reportId) }
  });
};

// Update an error report's investigation status and admin notes
const updateErrorReportStatus = async (reportId, { status, adminNotes, resolvedById }) => {
  const normalizedStatus = String(status || "").toLowerCase().trim();
  if (!ALLOWED_STATUSES.has(normalizedStatus)) {
    const error = new Error("Status must be open, investigating, or resolved.");
    error.statusCode = 400;
    throw error;
  }

  const existing = await prisma.errorReport.findUnique({
    where: { id: Number(reportId) }
  });
  if (!existing) {
    const error = new Error("Error report not found.");
    error.statusCode = 404;
    throw error;
  }

  const updateData = {
    status: normalizedStatus,
    adminNotes: adminNotes !== undefined ? clipText(adminNotes, 2000) : existing.adminNotes
  };

  if (normalizedStatus === "resolved") {
    updateData.resolvedById = resolvedById ? Number(resolvedById) : existing.resolvedById;
    updateData.resolvedAt = new Date();
  } else {
    updateData.resolvedAt = null;
  }

  return prisma.errorReport.update({
    where: { id: Number(reportId) },
    data: updateData
  });
};

module.exports = {
  shouldLogClientTelemetry,
  checkErrorReportRateLimit,
  createErrorReport,
  listErrorReports,
  getErrorReportById,
  updateErrorReportStatus
};
