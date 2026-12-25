const prisma = require("../../config/db");
const { notifyLogisticLowCoilStock } = require("../../services/notificationManagerService");
const {
  lockCoilInventoryRowById,
  isUniqueConstraintError
} = require("../../utils/concurrencyHelper");
const {
  METERS_PER_COIL_ROLL,
  roundMeters,
  resolveCoilAvailableMeters,
  computeRollCountFromMeters,
  getCoilStockStatus,
  restockCoilRecordInTx
} = require("../../services/coilInventoryService");
const {
  archiveCoilInTx,
  restoreCoilInTx
} = require("../../services/coilArchiveService");
const { formatOrderNumber } = require("../../utils/orderNumberFormatter");
const {
  STAFF_INVENTORY_ROLES,
  emitToAuthenticatedRoles
} = require("../../utils/socketEmitHelper");

const OFFICIAL_COIL_COLORS = [
  "Marshall Dark Gray",
  "Saipan Brown",
  "Tongan Red",
  "Maori Green",
  "Samoan Beige",
  "Seafoam Green",
  "Fijian White",
  "Hawaiian Blue",
  "Tahiti Grey",
  "Kauai Dark",
  "Aussie Red",
  "New Zealand Green",
  "Nauru Blue",
  "New Guinea Brown"
];

const getCoilStatus = (coil) => {
  const count = typeof coil === "object" ? (coil.coilCount ?? 0) : Number(coil);
  const minAlert = (typeof coil === "object" && coil.minAlertCount != null) ? coil.minAlertCount : 1;
  if (count <= 0) return "Out of Stock";
  if (count <= minAlert) return "Low Stock";
  return "Optimal";
};

const getCoils = async (req, res) => {
  try {
    const { thickness, color, status, archived } = req.query;
    const where = {};
    if (archived === "true") where.isArchived = true;
    else if (archived !== "all") where.isArchived = false;
    if (thickness && thickness !== "all" && thickness !== "ALL") where.thickness = thickness;
    if (color && color !== "all" && color !== "ALL") where.color = { contains: color, mode: "insensitive" };

    const coils = await prisma.coilInventory.findMany({
      where,
      orderBy: [
        { thickness: "asc" },
        { color: "asc" }
      ]
    });

    const enriched = coils.map((c) => {
      const linearMeters = resolveCoilAvailableMeters(c);
      const count = computeRollCountFromMeters(linearMeters);
      const stockStatus = getCoilStockStatus({ ...c, availableMeters: linearMeters, coilCount: count });
      return {
        ...c,
        coilCount: count,
        availableMeters: linearMeters,
        linearMeters,
        metersPerRoll: METERS_PER_COIL_ROLL,
        stockStatus,
        status: c.isArchived ? "Archived" : stockStatus
      };
    });

    let filtered = enriched;
    if (status && status !== "all" && status !== "ALL") {
      filtered = enriched.filter((c) => c.status.toLowerCase() === status.toLowerCase());
    }

    res.status(200).json({ success: true, data: filtered });
  } catch (error) {
    console.error("Failed to fetch coils:", error);
    res.status(500).json({ success: false, error: "Failed to fetch coil inventory" });
  }
};

const getCoilSummary = async (req, res) => {
  try {
    const [coils, archivedCount] = await Promise.all([
      prisma.coilInventory.findMany({ where: { isArchived: false } }),
      prisma.coilInventory.count({ where: { isArchived: true } })
    ]);
    let totalRolls = 0;
    let totalMeters = 0;
    let optimalCount = 0;
    let lowCount = 0;
    let criticalCount = 0;

    const thicknessCounts = {
      "0.35mm": 0,
      "0.40mm": 0,
      "0.50mm": 0,
      "0.60mm": 0
    };

    for (const c of coils) {
      const meters = resolveCoilAvailableMeters(c);
      const count = computeRollCountFromMeters(meters);
      totalRolls += count;
      totalMeters += meters;
      thicknessCounts[c.thickness] = (thicknessCounts[c.thickness] || 0) + count;

      const status = getCoilStockStatus({ ...c, availableMeters: meters, coilCount: count });
      if (status === "Out of Stock") criticalCount++;
      else if (status === "Low Stock") lowCount++;
      else optimalCount++;
    }

    res.status(200).json({
      success: true,
      data: {
        totalCoils: totalRolls,
        totalRolls,
        totalMeters: Math.round(totalMeters),
        metersPerRoll: METERS_PER_COIL_ROLL,
        totalVariants: coils.length,
        archivedCount,
        thicknessCounts,
        optimalCount,
        lowCount,
        criticalCount
      }
    });
  } catch (error) {
    console.error("Failed to fetch coil summary:", error);
    res.status(500).json({ success: false, error: "Failed to fetch coil summary" });
  }
};

const deductCoil = async (req, res) => {
  const { coilId, coilsDeducted, metersDeducted, orderId, reason } = req.body;
  const staffId = req.user?.userId || req.user?.id || null;

  try {
    const id = parseInt(coilId, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, error: "A valid coil ID is required." });
    }
    const countToDeduct = parseInt(coilsDeducted ?? metersDeducted ?? 1, 10);

    if (isNaN(countToDeduct) || countToDeduct <= 0) {
      return res.status(400).json({ success: false, error: "A valid positive integer number of coils (rolls) is required." });
    }

    const result = await prisma.$transaction(async (tx) => {
      
      const lockedCoil = await lockCoilInventoryRowById(tx, id);
      if (!lockedCoil) {
        const notFoundErr = new Error("Coil inventory record not found");
        notFoundErr.statusCode = 404;
        throw notFoundErr;
      }

      if (lockedCoil.isArchived) {
        const archivedErr = new Error(
          `Coil material ${lockedCoil.thickness} ${lockedCoil.color} is archived. Restore it before deducting stock.`
        );
        archivedErr.statusCode = 400;
        throw archivedErr;
      }

      const previousMeters = resolveCoilAvailableMeters(lockedCoil);
      const previousCount = computeRollCountFromMeters(previousMeters);

      if (previousCount < countToDeduct) {
        const stockErr = new Error(
          `Insufficient coil stock. Current available: ${previousCount} roll(s), requested deduction: ${countToDeduct} roll(s).`
        );
        stockErr.statusCode = 400;
        throw stockErr;
      }

      const metersToDeduct = roundMeters(countToDeduct * METERS_PER_COIL_ROLL);
      const remainingMeters = roundMeters(Math.max(0, previousMeters - metersToDeduct));
      const remainingCount = computeRollCountFromMeters(remainingMeters);

      const updatedCoil = await tx.coilInventory.update({
        where: { id },
        data: {
          coilCount: remainingCount,
          availableMeters: remainingMeters
        }
      });

      const log = await tx.coilInventoryLog.create({
        data: {
          coilId: id,
          userId: staffId ? parseInt(staffId, 10) : null,
          orderId: orderId ? parseInt(orderId, 10) : null,
          previousCount,
          coilsDeducted: Math.max(0, previousCount - remainingCount),
          remainingCount,
          previousMeters,
          metersDeducted: roundMeters(previousMeters - remainingMeters),
          remainingMeters,
          actionType: "deduction",
          reason: reason || (orderId ? `Production Order ${formatOrderNumber(orderId)}` : "Manual roll-forming job deduction")
        }
      });

      return { updatedCoil, log, coil: lockedCoil, remainingCount };
    });

    const newStatus = getCoilStockStatus(result.updatedCoil);

    const io = req.app.get("io");
    if (io) {
      emitToAuthenticatedRoles(io, STAFF_INVENTORY_ROLES, "coil_inventory_updated", {
        coilId: id,
        thickness: result.coil.thickness,
        color: result.coil.color,
        coilCount: result.remainingCount,
        remainingCount: result.remainingCount,
        coilsDeducted: countToDeduct,
        status: newStatus
      });
      notifyLogisticLowCoilStock({ io, coil: result.updatedCoil, status: newStatus });
    }

    res.status(200).json({
      success: true,
      message: `Successfully deducted ${countToDeduct} coil roll(s) from ${result.coil.thickness} ${result.coil.color}.`,
      data: { updatedCoil: result.updatedCoil, log: result.log }
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, error: error.message });
    }
    console.error("Failed to deduct coil:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to process deduction" });
  }
};

const restockCoil = async (req, res) => {
  const { coilId, coilsAdded, metersAdded, reason } = req.body;
  const staffId = req.user?.userId || req.user?.id || null;

  try {
    const id = parseInt(coilId, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, error: "A valid coil ID is required." });
    }
    const countToAdd = parseInt(coilsAdded ?? metersAdded ?? 1, 10);

    if (isNaN(countToAdd) || countToAdd <= 0) {
      return res.status(400).json({ success: false, error: "A valid positive integer number of coils (rolls) to add is required." });
    }

    const result = await prisma.$transaction(async (tx) => {
      
      return restockCoilRecordInTx(tx, {
        coilId: id,
        coilsAdded: countToAdd,
        staffId,
        reason: reason || "Coil roll delivery restock"
      });
    });

    const newStatus = getCoilStockStatus(result.updatedCoil);

    const io = req.app.get("io");
    if (io) {
      emitToAuthenticatedRoles(io, STAFF_INVENTORY_ROLES, "coil_inventory_updated", {
        coilId: id,
        thickness: result.coil.thickness,
        color: result.coil.color,
        coilCount: result.remainingCount,
        remainingCount: result.remainingCount,
        coilsAdded: countToAdd,
        status: newStatus
      });
    }

    res.status(200).json({
      success: true,
      message: `Successfully restocked ${countToAdd} coil roll(s) for ${result.coil.thickness} ${result.coil.color}.`,
      data: { updatedCoil: result.updatedCoil, log: result.log }
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, error: error.message });
    }
    console.error("Failed to restock coil:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to process restock" });
  }
};

const bulkRestockCoils = async (req, res) => {
  const { items, coilIds, coilsAdded, reason } = req.body;
  const staffId = req.user?.userId || req.user?.id || null;

  try {
    let normalizedInput = [];
    if (Array.isArray(items) && items.length > 0) {
      normalizedInput = items;
    } else if (Array.isArray(coilIds) && coilIds.length > 0) {
      normalizedInput = coilIds.map((id) => ({ coilId: id, coilsAdded }));
    } else {
      return res.status(400).json({
        success: false,
        error: "Please select at least one coil finish to restock."
      });
    }

    if (normalizedInput.length > 100) {
      return res.status(400).json({
        success: false,
        error: "You can restock up to 100 coil finishes in a single batch."
      });
    }

    
    const mergedById = new Map();
    for (const entry of normalizedInput) {
      const parsedId = parseInt(entry?.coilId, 10);
      const parsedCount = parseInt(entry?.coilsAdded, 10);
      if (isNaN(parsedId) || parsedId <= 0) {
        return res.status(400).json({
          success: false,
          error: "Every selected coil must have a valid coil ID."
        });
      }
      if (isNaN(parsedCount) || parsedCount <= 0) {
        return res.status(400).json({
          success: false,
          error: "Every selected coil must have at least 1 roll to add."
        });
      }
      mergedById.set(parsedId, (mergedById.get(parsedId) || 0) + parsedCount);
    }

    
    const orderedItems = Array.from(mergedById.entries())
      .sort(([idA], [idB]) => idA - idB)
      .map(([coilId, count]) => ({ coilId, coilsAdded: count }));

    const cleanReason = typeof reason === "string" && reason.trim()
      ? reason.trim()
      : "Bulk coil shipment delivery replenishment";

    const batchResult = await prisma.$transaction(async (tx) => {
      const updatedCoils = [];
      const logs = [];
      let totalRollsAdded = 0;
      let totalMetersAdded = 0;

      for (const item of orderedItems) {
        const resEntry = await restockCoilRecordInTx(tx, {
          coilId: item.coilId,
          coilsAdded: item.coilsAdded,
          staffId,
          reason: cleanReason
        });
        updatedCoils.push({
          ...resEntry.updatedCoil,
          status: getCoilStockStatus(resEntry.updatedCoil)
        });
        logs.push(resEntry.log);
        totalRollsAdded += item.coilsAdded;
        totalMetersAdded = roundMeters(totalMetersAdded + resEntry.metersToAdd);
      }

      return { updatedCoils, logs, totalRollsAdded, totalMetersAdded };
    });

    const io = req.app?.get ? req.app.get("io") : null;
    if (io) {
      emitToAuthenticatedRoles(io, STAFF_INVENTORY_ROLES, "coil_inventory_updated", {
        type: "batch_restocked",
        totalCoilsUpdated: batchResult.updatedCoils.length,
        totalRollsAdded: batchResult.totalRollsAdded,
        totalMetersAdded: batchResult.totalMetersAdded
      });
    }

    res.status(200).json({
      success: true,
      message: `Successfully restocked ${batchResult.totalRollsAdded} coil roll(s) across ${batchResult.updatedCoils.length} finish(es).`,
      data: batchResult
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, error: error.message });
    }
    console.error("Failed to process bulk coil restock:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to process bulk coil restock." });
  }
};

const getCoilLogs = async (req, res) => {
  try {
    const { coilId, limit = 50 } = req.query;
    const where = {};
    if (coilId) {
      const parsedCoilId = parseInt(coilId, 10);
      if (isNaN(parsedCoilId) || parsedCoilId <= 0) {
        return res.status(400).json({ success: false, error: "Invalid coil ID filter." });
      }
      where.coilId = parsedCoilId;
    }

    const safeLimit = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));

    const logs = await prisma.coilInventoryLog.findMany({
      where,
      take: safeLimit,
      orderBy: { createdAt: "desc" },
      include: {
        coil: {
          select: { thickness: true, color: true }
        },
        user: {
          select: { email: true }
        },
        order: {
          select: { id: true, customerName: true }
        }
      }
    });

    res.status(200).json({ success: true, data: logs });
  } catch (error) {
    console.error("Failed to fetch coil logs:", error);
    res.status(500).json({ success: false, error: "Failed to fetch audit logs" });
  }
};

const addCoil = async (req, res) => {
  const { thickness, color, colors, coilCount = 1, minAlertCount = 1 } = req.body;
  const staffId = req.user?.userId || req.user?.id || null;

  try {
    if (!thickness || typeof thickness !== "string" || !thickness.trim()) {
      return res.status(400).json({ success: false, error: "Coil thickness gauge is required (ex. 0.40mm, 0.70mm)." });
    }

    let normalizedThickness = thickness.trim();
    if (!normalizedThickness.toLowerCase().endsWith("mm")) {
      normalizedThickness = `${normalizedThickness}mm`;
    }

    const thicknessMatch = normalizedThickness.match(/^(\d+(\.\d+)?)mm$/i);
    if (!thicknessMatch) {
      return res.status(400).json({ success: false, error: "Invalid thickness format. Expected format like '0.40mm' or '0.70mm'." });
    }

    const numVal = parseFloat(thicknessMatch[1]);
    if (isNaN(numVal) || numVal <= 0 || numVal > 10.0) {
      return res.status(400).json({ success: false, error: "Coil thickness must be between 0.10mm and 10.00mm." });
    }

    let inputColors = [];
    if (Array.isArray(colors) && colors.length > 0) {
      inputColors = colors;
    } else if (color && typeof color === "string") {
      inputColors = [color];
    } else {
      return res.status(400).json({ success: false, error: "Please select at least one color from the 14 available official colors." });
    }

    const validColors = [];
    for (const c of inputColors) {
      if (typeof c !== "string") continue;
      const match = OFFICIAL_COIL_COLORS.find(oc => oc.toLowerCase() === c.trim().toLowerCase());
      if (match && !validColors.includes(match)) {
        validColors.push(match);
      }
    }

    if (validColors.length === 0) {
      return res.status(400).json({
        success: false,
        error: "None of the selected colors matched the 14 official coil colors.",
        availableColors: OFFICIAL_COIL_COLORS
      });
    }

    const initialCount = parseInt(coilCount, 10);
    const parsedInitialCount = isNaN(initialCount) || initialCount < 0 ? 1 : initialCount;
    const alertCount = parseInt(minAlertCount, 10);
    const parsedAlertCount = isNaN(alertCount) || alertCount < 0 ? 1 : alertCount;

    const existingCoils = await prisma.coilInventory.findMany({
      where: {
        thickness: normalizedThickness,
        color: { in: validColors }
      }
    });

    const existingColorNames = existingCoils.map(ec => ec.color);
    const archivedExistingNames = existingCoils.filter(ec => ec.isArchived).map(ec => ec.color);
    const colorsToCreate = validColors.filter(vc => !existingColorNames.includes(vc));

    if (colorsToCreate.length === 0) {
      const archivedHint = archivedExistingNames.length > 0
        ? ` Archived coil(s): ${archivedExistingNames.join(", ")} — restore them from the Archived Coils tab instead of adding duplicates.`
        : "";
      return res.status(409).json({
        success: false,
        error: `All selected colors for thickness ${normalizedThickness} already exist in inventory (${existingColorNames.join(", ")}).${archivedHint}`,
        alreadyExisted: existingColorNames,
        archivedExisting: archivedExistingNames
      });
    }

    const createdCoils = await prisma.$transaction(async (tx) => {
      const created = [];
      for (const col of colorsToCreate) {
        const newCoil = await tx.coilInventory.create({
          data: {
            name: "Steel Coil",
            thickness: normalizedThickness,
            color: col,
            coilCount: parsedInitialCount,
            minAlertCount: parsedAlertCount,
            availableMeters: parsedInitialCount * METERS_PER_COIL_ROLL
          }
        });

        await tx.coilInventoryLog.create({
          data: {
            coilId: newCoil.id,
            userId: staffId ? parseInt(staffId, 10) : null,
            previousCount: 0,
            coilsDeducted: -parsedInitialCount,
            remainingCount: parsedInitialCount,
            previousMeters: 0,
            metersDeducted: -parsedInitialCount * METERS_PER_COIL_ROLL,
            remainingMeters: parsedInitialCount * METERS_PER_COIL_ROLL,
            actionType: "creation",
            reason: `Initial stock provisioning for gauge/color: ${normalizedThickness} ${col}`
          }
        });

        created.push({
          ...newCoil,
          status: getCoilStatus(newCoil)
        });
      }
      return created;
    });

    const io = req.app?.get ? req.app.get("io") : null;
    if (io) {
      emitToAuthenticatedRoles(io, STAFF_INVENTORY_ROLES, "coil_inventory_updated", {
        type: "batch_created",
        thickness: normalizedThickness,
        createdCount: createdCoils.length
      });
    }

    res.status(201).json({
      success: true,
      message: `Successfully provisioned ${createdCoils.length} new coil record(s) for ${normalizedThickness}.`,
      data: createdCoils,
      alreadyExisted: existingColorNames
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({
        success: false,
        error: "One or more of the selected coil specifications were just added by another staff member. Please refresh and try again."
      });
    }
    console.error("Failed to add coil specification:", error);
    res.status(500).json({ success: false, error: error.message || "Failed to add coil specification" });
  }
};

const archiveCoil = async (req, res) => {
  const staffId = req.user?.userId || req.user?.id || null;
  const reason = typeof req.body?.reason === "string" ? req.body.reason : "";

  try {
    const result = await prisma.$transaction(async (tx) =>
      archiveCoilInTx(tx, {
        coilId: req.params.id,
        staffId,
        reason
      })
    );

    const io = req.app?.get ? req.app.get("io") : null;
    if (io) {
      emitToAuthenticatedRoles(io, STAFF_INVENTORY_ROLES, "coil_inventory_updated", {
        type: "coil_archived",
        coilId: result.updatedCoil.id,
        thickness: result.updatedCoil.thickness,
        color: result.updatedCoil.color,
        isArchived: true
      });
      io.emit("product_catalog_updated", {
        action: "coil_archived",
        thickness: result.updatedCoil.thickness,
        color: result.updatedCoil.color
      });
    }

    res.status(200).json({
      success: true,
      message: `${result.updatedCoil.thickness} ${result.updatedCoil.color} has been archived and can no longer be used by Sales or ordered by customers.`,
      data: {
        ...result.updatedCoil,
        coilCount: result.currentRolls,
        availableMeters: result.currentMeters,
        status: "Archived"
      }
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, error: error.message });
    }
    console.error("Failed to archive coil:", error);
    res.status(500).json({ success: false, error: "Failed to archive coil material. Please try again." });
  }
};

const restoreCoil = async (req, res) => {
  const staffId = req.user?.userId || req.user?.id || null;
  const reason = typeof req.body?.reason === "string" ? req.body.reason : "";

  try {
    const result = await prisma.$transaction(async (tx) =>
      restoreCoilInTx(tx, {
        coilId: req.params.id,
        staffId,
        reason
      })
    );

    const restoredStockStatus = getCoilStockStatus({
      ...result.updatedCoil,
      availableMeters: result.currentMeters,
      coilCount: result.currentRolls
    });

    const io = req.app?.get ? req.app.get("io") : null;
    if (io) {
      emitToAuthenticatedRoles(io, STAFF_INVENTORY_ROLES, "coil_inventory_updated", {
        type: "coil_restored",
        coilId: result.updatedCoil.id,
        thickness: result.updatedCoil.thickness,
        color: result.updatedCoil.color,
        isArchived: false,
        status: restoredStockStatus
      });
      io.emit("product_catalog_updated", {
        action: "coil_restored",
        thickness: result.updatedCoil.thickness,
        color: result.updatedCoil.color
      });
    }

    res.status(200).json({
      success: true,
      message: `${result.updatedCoil.thickness} ${result.updatedCoil.color} has been restored to active Coil Inventory.`,
      data: {
        ...result.updatedCoil,
        coilCount: result.currentRolls,
        availableMeters: result.currentMeters,
        stockStatus: restoredStockStatus,
        status: restoredStockStatus
      }
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, error: error.message });
    }
    console.error("Failed to restore coil:", error);
    res.status(500).json({ success: false, error: "Failed to restore archived coil material. Please try again." });
  }
};

module.exports = {
  METERS_PER_COIL_ROLL,
  getCoils,
  getCoilSummary,
  deductCoil,
  restockCoil,
  bulkRestockCoils,
  getCoilLogs,
  addCoil,
  archiveCoil,
  restoreCoil,
  OFFICIAL_COIL_COLORS
};

