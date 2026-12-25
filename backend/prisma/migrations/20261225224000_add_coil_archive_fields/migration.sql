-- Add soft-archive columns to CoilInventory without altering existing records
ALTER TABLE "CoilInventory"
  ADD COLUMN IF NOT EXISTS "isArchived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMP(3);

-- Add index to keep active and archived coil queries fast
CREATE INDEX IF NOT EXISTS "CoilInventory_isArchived_idx" ON "CoilInventory"("isArchived");
