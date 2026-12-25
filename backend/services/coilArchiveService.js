const { lockCoilInventoryRowById } = require("../utils/concurrencyHelper");
const {
  resolveCoilAvailableMeters,
  computeRollCountFromMeters
} = require("./coilInventoryService");

const parseValidCoilId = (rawCoilId) => {
  const coilId = parseInt(rawCoilId, 10);
  if (!Number.isInteger(coilId) || coilId <= 0) {
    const error = new Error("A valid coil ID is required.");
    error.statusCode = 400;
    throw error;
  }
  return coilId;
};

// Soft-archive a coil while keeping its physical rolls, meters, and history intact
const archiveCoilInTx = async (tx, { coilId: rawCoilId, staffId = null, reason = "" }) => {
  const coilId = parseValidCoilId(rawCoilId);
  const lockedCoil = await lockCoilInventoryRowById(tx, coilId);

  if (!lockedCoil) {
    const error = new Error("Coil material not found in inventory.");
    error.statusCode = 404;
    throw error;
  }

  if (lockedCoil.isArchived) {
    const error = new Error(
      `${lockedCoil.thickness} ${lockedCoil.color} is already archived.`
    );
    error.statusCode = 400;
    throw error;
  }

  const currentMeters = resolveCoilAvailableMeters(lockedCoil);
  const currentRolls = computeRollCountFromMeters(currentMeters);
  const cleanReason =
    typeof reason === "string" && reason.trim()
      ? reason.trim()
      : "Coil material archived by Logistics";

  const updatedCoil = await tx.coilInventory.update({
    where: { id: coilId },
    data: {
      isArchived: true,
      archivedAt: new Date()
    }
  });

  const log = await tx.coilInventoryLog.create({
    data: {
      coilId,
      userId: staffId ? parseInt(staffId, 10) : null,
      previousCount: currentRolls,
      coilsDeducted: 0,
      remainingCount: currentRolls,
      previousMeters: currentMeters,
      metersDeducted: 0,
      remainingMeters: currentMeters,
      actionType: "archive",
      reason: cleanReason
    }
  });

  return { updatedCoil, log, coil: lockedCoil, currentRolls, currentMeters };
};

// Restore an archived coil so Sales and customers can use it again
const restoreCoilInTx = async (tx, { coilId: rawCoilId, staffId = null, reason = "" }) => {
  const coilId = parseValidCoilId(rawCoilId);
  const lockedCoil = await lockCoilInventoryRowById(tx, coilId);

  if (!lockedCoil) {
    const error = new Error("Archived coil material not found.");
    error.statusCode = 404;
    throw error;
  }

  if (!lockedCoil.isArchived) {
    const error = new Error(
      `${lockedCoil.thickness} ${lockedCoil.color} is already active and does not need to be restored.`
    );
    error.statusCode = 400;
    throw error;
  }

  const currentMeters = resolveCoilAvailableMeters(lockedCoil);
  const currentRolls = computeRollCountFromMeters(currentMeters);
  const cleanReason =
    typeof reason === "string" && reason.trim()
      ? reason.trim()
      : "Coil material restored to active inventory by Logistics";

  const updatedCoil = await tx.coilInventory.update({
    where: { id: coilId },
    data: {
      isArchived: false,
      archivedAt: null
    }
  });

  const log = await tx.coilInventoryLog.create({
    data: {
      coilId,
      userId: staffId ? parseInt(staffId, 10) : null,
      previousCount: currentRolls,
      coilsDeducted: 0,
      remainingCount: currentRolls,
      previousMeters: currentMeters,
      metersDeducted: 0,
      remainingMeters: currentMeters,
      actionType: "restore",
      reason: cleanReason
    }
  });

  return { updatedCoil, log, coil: lockedCoil, currentRolls, currentMeters };
};

module.exports = {
  archiveCoilInTx,
  restoreCoilInTx
};
