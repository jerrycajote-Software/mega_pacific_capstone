-- Add nullable HMAC-SHA256 email lookup hash columns and indexes for encrypted email support

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailHash" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "User_emailHash_key" ON "User"("emailHash");

ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "customerEmailHash" TEXT;
CREATE INDEX IF NOT EXISTS "Order_customerEmailHash_idx" ON "Order"("customerEmailHash");

ALTER TABLE "ErrorReport" ADD COLUMN IF NOT EXISTS "reporterEmailHash" TEXT;
CREATE INDEX IF NOT EXISTS "ErrorReport_reporterEmailHash_idx" ON "ErrorReport"("reporterEmailHash");

ALTER TABLE "AccountDeletionRequest" ADD COLUMN IF NOT EXISTS "customerEmailHash" TEXT;
CREATE INDEX IF NOT EXISTS "AccountDeletionRequest_customerEmailHash_status_idx" ON "AccountDeletionRequest"("customerEmailHash", "status");

ALTER TABLE "StaffSupportThread" ADD COLUMN IF NOT EXISTS "staffEmailHash" TEXT;
CREATE INDEX IF NOT EXISTS "StaffSupportThread_staffEmailHash_idx" ON "StaffSupportThread"("staffEmailHash");
