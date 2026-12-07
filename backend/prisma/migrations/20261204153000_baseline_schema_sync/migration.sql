-- Idempotent baseline catch-up migration
-- Synchronizes early migrations (20260409 through 20261201) with the current 30-table Prisma schema
-- Safe to run on both existing databases and brand-new deployments

-- Drop legacy columns removed in earlier schema pushes
ALTER TABLE "User" DROP COLUMN IF EXISTS "name";
ALTER TABLE "User" DROP COLUMN IF EXISTS "avatarUrl";

ALTER TABLE "Order" DROP COLUMN IF EXISTS "address";
ALTER TABLE "Order" DROP COLUMN IF EXISTS "cityProvince";
ALTER TABLE "Order" DROP COLUMN IF EXISTS "contactNumber";
ALTER TABLE "Order" DROP COLUMN IF EXISTS "zipCode";

-- Add missing columns to pre-existing tables
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "otpCode" TEXT,
  ADD COLUMN IF NOT EXISTS "otpExpiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "lastOtpSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "resetOtpCode" TEXT,
  ADD COLUMN IF NOT EXISTS "resetOtpExpiresAt" TIMESTAMP(3);

ALTER TABLE "Product"
  ADD COLUMN IF NOT EXISTS "originalPrice" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "discountPercent" DOUBLE PRECISION NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS "videoUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "color" TEXT,
  ADD COLUMN IF NOT EXISTS "isPreOrder" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "effectiveWidth" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "nominalWidth" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "ribHeight" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "effectiveWidthDesc" TEXT,
  ADD COLUMN IF NOT EXISTS "nominalWidthDesc" TEXT,
  ADD COLUMN IF NOT EXISTS "ribHeightDesc" TEXT,
  ADD COLUMN IF NOT EXISTS "thickness" TEXT DEFAULT '0.35mm',
  ADD COLUMN IF NOT EXISTS "colors" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "maxMeters" DOUBLE PRECISION DEFAULT 21.0;

ALTER TABLE "ProductVariant"
  ADD COLUMN IF NOT EXISTS "color" TEXT,
  ADD COLUMN IF NOT EXISTS "originalPrice" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "discountPercent" DOUBLE PRECISION NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS "thickness" TEXT;

ALTER TABLE "Review"
  ADD COLUMN IF NOT EXISTS "orderId" INTEGER;

ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "fulfillmentType" TEXT NOT NULL DEFAULT 'Delivery',
  ADD COLUMN IF NOT EXISTS "shippingName" TEXT,
  ADD COLUMN IF NOT EXISTS "shippingContactNumber" TEXT,
  ADD COLUMN IF NOT EXISTS "shippingAddress" TEXT,
  ADD COLUMN IF NOT EXISTS "shippingCity" TEXT,
  ADD COLUMN IF NOT EXISTS "shippingProvince" TEXT,
  ADD COLUMN IF NOT EXISTS "shippingZipCode" TEXT,
  ADD COLUMN IF NOT EXISTS "statusUpdatedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "paymentProofUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "balanceConfirmedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "balanceConfirmedById" INTEGER,
  ADD COLUMN IF NOT EXISTS "balanceConfirmedByName" TEXT;

ALTER TABLE "OrderItem"
  ADD COLUMN IF NOT EXISTS "color" TEXT,
  ADD COLUMN IF NOT EXISTS "customLength" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "thickness" TEXT;

-- Create role profile tables
CREATE TABLE IF NOT EXISTS "CustomerProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT,
    "contactNumber" TEXT,
    "address" TEXT,
    "city" TEXT,
    "province" TEXT,
    "zipCode" TEXT,
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AdminProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT,
    "contactNumber" TEXT,
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SuperAdminProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT,
    "contactNumber" TEXT,
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SuperAdminProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "OwnerProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT,
    "contactNumber" TEXT,
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OwnerProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SalesProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT,
    "contactNumber" TEXT,
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "LogisticProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT,
    "contactNumber" TEXT,
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LogisticProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "FinanceProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT,
    "contactNumber" TEXT,
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceProfile_pkey" PRIMARY KEY ("id")
);

-- Create customer address and session tables
CREATE TABLE IF NOT EXISTS "Address" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "contactNumber" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "province" TEXT NOT NULL,
    "zipCode" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "UserSession" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "deviceInfo" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActive" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "loggedOutAt" TIMESTAMP(3),

    CONSTRAINT "UserSession_pkey" PRIMARY KEY ("id")
);

-- Create customer inquiry, review reply, and legacy inventory log tables
CREATE TABLE IF NOT EXISTS "Inquiry" (
    "id" SERIAL NOT NULL,
    "customerId" INTEGER NOT NULL,
    "subject" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Inquiry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Message" (
    "id" SERIAL NOT NULL,
    "inquiryId" INTEGER NOT NULL,
    "senderId" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ReviewReply" (
    "id" SERIAL NOT NULL,
    "reviewId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewReply_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "InventoryLog" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "variantId" INTEGER,
    "addedBy" INTEGER,
    "previousStock" INTEGER NOT NULL,
    "addedQuantity" INTEGER NOT NULL,
    "newStock" INTEGER NOT NULL,
    "reason" TEXT DEFAULT 'Restock',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryLog_pkey" PRIMARY KEY ("id")
);

-- Create system settings, expenses, and raw coil inventory tables
CREATE TABLE IF NOT EXISTS "SystemSetting" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "description" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Expense" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Approved',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CoilInventory" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Steel Coil',
    "thickness" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "coilCount" INTEGER NOT NULL DEFAULT 1,
    "minAlertCount" INTEGER NOT NULL DEFAULT 1,
    "availableMeters" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "minAlertMeters" DOUBLE PRECISION NOT NULL DEFAULT 200,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoilInventory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CoilInventoryLog" (
    "id" SERIAL NOT NULL,
    "coilId" INTEGER NOT NULL,
    "userId" INTEGER,
    "orderId" INTEGER,
    "previousCount" INTEGER NOT NULL DEFAULT 0,
    "coilsDeducted" INTEGER NOT NULL DEFAULT 0,
    "remainingCount" INTEGER NOT NULL DEFAULT 0,
    "previousMeters" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "metersDeducted" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "remainingMeters" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "actionType" TEXT NOT NULL DEFAULT 'deduction',
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoilInventoryLog_pkey" PRIMARY KEY ("id")
);

-- Create refund, error report, account deletion, and staff support tables
CREATE TABLE IF NOT EXISTS "Refund" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "processedBy" INTEGER,
    "transactionReference" TEXT,
    "notes" TEXT,
    "refundedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "OrderRefundRequest" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "requestedAmount" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" INTEGER,
    "salesNotes" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderRefundRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ErrorReport" (
    "id" SERIAL NOT NULL,
    "traceId" TEXT NOT NULL,
    "userId" INTEGER,
    "reporterName" TEXT,
    "reporterEmail" TEXT,
    "reporterRole" TEXT NOT NULL DEFAULT 'guest',
    "portal" TEXT NOT NULL DEFAULT 'customer',
    "source" TEXT NOT NULL DEFAULT 'frontend_runtime',
    "pageUrl" TEXT NOT NULL,
    "apiEndpoint" TEXT,
    "httpStatus" INTEGER,
    "errorMessage" TEXT NOT NULL,
    "stackTrace" TEXT,
    "componentStack" TEXT,
    "userDescription" TEXT,
    "browserInfo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "adminNotes" TEXT,
    "resolvedById" INTEGER,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ErrorReport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AccountDeletionRequest" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "customerName" TEXT,
    "customerEmail" TEXT NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" INTEGER,
    "adminNotes" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountDeletionRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "StaffSupportThread" (
    "id" SERIAL NOT NULL,
    "staffId" INTEGER NOT NULL,
    "staffRole" TEXT NOT NULL,
    "staffName" TEXT,
    "staffEmail" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'system_problem',
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "subject" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastMessagePreview" TEXT,
    "staffUnreadCount" INTEGER NOT NULL DEFAULT 0,
    "adminUnreadCount" INTEGER NOT NULL DEFAULT 0,
    "resolvedById" INTEGER,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffSupportThread_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "StaffSupportMessage" (
    "id" SERIAL NOT NULL,
    "threadId" INTEGER NOT NULL,
    "senderId" INTEGER NOT NULL,
    "senderRole" TEXT NOT NULL,
    "senderName" TEXT,
    "content" TEXT NOT NULL,
    "imageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffSupportMessage_pkey" PRIMARY KEY ("id")
);

-- Create unique and secondary indexes missing from earlier migrations
CREATE UNIQUE INDEX IF NOT EXISTS "CustomerProfile_userId_key" ON "CustomerProfile"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "AdminProfile_userId_key" ON "AdminProfile"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "SuperAdminProfile_userId_key" ON "SuperAdminProfile"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "OwnerProfile_userId_key" ON "OwnerProfile"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "SalesProfile_userId_key" ON "SalesProfile"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "LogisticProfile_userId_key" ON "LogisticProfile"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "FinanceProfile_userId_key" ON "FinanceProfile"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "Product_name_key" ON "Product"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "ReviewReply_reviewId_key" ON "ReviewReply"("reviewId");
CREATE UNIQUE INDEX IF NOT EXISTS "UserSession_sessionToken_key" ON "UserSession"("sessionToken");
CREATE UNIQUE INDEX IF NOT EXISTS "SystemSetting_key_key" ON "SystemSetting"("key");
CREATE UNIQUE INDEX IF NOT EXISTS "Expense_reference_key" ON "Expense"("reference");
CREATE UNIQUE INDEX IF NOT EXISTS "CoilInventory_thickness_color_key" ON "CoilInventory"("thickness", "color");
CREATE UNIQUE INDEX IF NOT EXISTS "Refund_orderId_key" ON "Refund"("orderId");
CREATE UNIQUE INDEX IF NOT EXISTS "OrderRefundRequest_orderId_key" ON "OrderRefundRequest"("orderId");

CREATE INDEX IF NOT EXISTS "OrderRefundRequest_status_createdAt_idx" ON "OrderRefundRequest"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "OrderRefundRequest_userId_createdAt_idx" ON "OrderRefundRequest"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "ErrorReport_status_createdAt_idx" ON "ErrorReport"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "ErrorReport_portal_idx" ON "ErrorReport"("portal");
CREATE INDEX IF NOT EXISTS "ErrorReport_traceId_idx" ON "ErrorReport"("traceId");
CREATE INDEX IF NOT EXISTS "AccountDeletionRequest_userId_status_idx" ON "AccountDeletionRequest"("userId", "status");
CREATE INDEX IF NOT EXISTS "AccountDeletionRequest_status_createdAt_idx" ON "AccountDeletionRequest"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "StaffSupportThread_staffId_lastMessageAt_idx" ON "StaffSupportThread"("staffId", "lastMessageAt");
CREATE INDEX IF NOT EXISTS "StaffSupportThread_status_lastMessageAt_idx" ON "StaffSupportThread"("status", "lastMessageAt");
CREATE INDEX IF NOT EXISTS "StaffSupportThread_staffRole_category_idx" ON "StaffSupportThread"("staffRole", "category");
CREATE INDEX IF NOT EXISTS "StaffSupportMessage_threadId_createdAt_idx" ON "StaffSupportMessage"("threadId", "createdAt");

-- Add missing foreign key constraints idempotently
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerProfile_userId_fkey') THEN
    ALTER TABLE "CustomerProfile" ADD CONSTRAINT "CustomerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AdminProfile_userId_fkey') THEN
    ALTER TABLE "AdminProfile" ADD CONSTRAINT "AdminProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SuperAdminProfile_userId_fkey') THEN
    ALTER TABLE "SuperAdminProfile" ADD CONSTRAINT "SuperAdminProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OwnerProfile_userId_fkey') THEN
    ALTER TABLE "OwnerProfile" ADD CONSTRAINT "OwnerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SalesProfile_userId_fkey') THEN
    ALTER TABLE "SalesProfile" ADD CONSTRAINT "SalesProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LogisticProfile_userId_fkey') THEN
    ALTER TABLE "LogisticProfile" ADD CONSTRAINT "LogisticProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FinanceProfile_userId_fkey') THEN
    ALTER TABLE "FinanceProfile" ADD CONSTRAINT "FinanceProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Address_userId_fkey') THEN
    ALTER TABLE "Address" ADD CONSTRAINT "Address_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Review_orderId_fkey') THEN
    ALTER TABLE "Review" ADD CONSTRAINT "Review_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Inquiry_customerId_fkey') THEN
    ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Message_inquiryId_fkey') THEN
    ALTER TABLE "Message" ADD CONSTRAINT "Message_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "Inquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Message_senderId_fkey') THEN
    ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ReviewReply_reviewId_fkey') THEN
    ALTER TABLE "ReviewReply" ADD CONSTRAINT "ReviewReply_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ReviewReply_userId_fkey') THEN
    ALTER TABLE "ReviewReply" ADD CONSTRAINT "ReviewReply_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryLog_productId_fkey') THEN
    ALTER TABLE "InventoryLog" ADD CONSTRAINT "InventoryLog_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryLog_variantId_fkey') THEN
    ALTER TABLE "InventoryLog" ADD CONSTRAINT "InventoryLog_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryLog_addedBy_fkey') THEN
    ALTER TABLE "InventoryLog" ADD CONSTRAINT "InventoryLog_addedBy_fkey" FOREIGN KEY ("addedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'UserSession_userId_fkey') THEN
    ALTER TABLE "UserSession" ADD CONSTRAINT "UserSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CoilInventoryLog_coilId_fkey') THEN
    ALTER TABLE "CoilInventoryLog" ADD CONSTRAINT "CoilInventoryLog_coilId_fkey" FOREIGN KEY ("coilId") REFERENCES "CoilInventory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CoilInventoryLog_userId_fkey') THEN
    ALTER TABLE "CoilInventoryLog" ADD CONSTRAINT "CoilInventoryLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CoilInventoryLog_orderId_fkey') THEN
    ALTER TABLE "CoilInventoryLog" ADD CONSTRAINT "CoilInventoryLog_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Refund_orderId_fkey') THEN
    ALTER TABLE "Refund" ADD CONSTRAINT "Refund_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Refund_userId_fkey') THEN
    ALTER TABLE "Refund" ADD CONSTRAINT "Refund_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Refund_processedBy_fkey') THEN
    ALTER TABLE "Refund" ADD CONSTRAINT "Refund_processedBy_fkey" FOREIGN KEY ("processedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OrderRefundRequest_orderId_fkey') THEN
    ALTER TABLE "OrderRefundRequest" ADD CONSTRAINT "OrderRefundRequest_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OrderRefundRequest_userId_fkey') THEN
    ALTER TABLE "OrderRefundRequest" ADD CONSTRAINT "OrderRefundRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OrderRefundRequest_reviewedById_fkey') THEN
    ALTER TABLE "OrderRefundRequest" ADD CONSTRAINT "OrderRefundRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ErrorReport_userId_fkey') THEN
    ALTER TABLE "ErrorReport" ADD CONSTRAINT "ErrorReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AccountDeletionRequest_userId_fkey') THEN
    ALTER TABLE "AccountDeletionRequest" ADD CONSTRAINT "AccountDeletionRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AccountDeletionRequest_reviewedById_fkey') THEN
    ALTER TABLE "AccountDeletionRequest" ADD CONSTRAINT "AccountDeletionRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StaffSupportThread_staffId_fkey') THEN
    ALTER TABLE "StaffSupportThread" ADD CONSTRAINT "StaffSupportThread_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StaffSupportThread_resolvedById_fkey') THEN
    ALTER TABLE "StaffSupportThread" ADD CONSTRAINT "StaffSupportThread_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StaffSupportMessage_threadId_fkey') THEN
    ALTER TABLE "StaffSupportMessage" ADD CONSTRAINT "StaffSupportMessage_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "StaffSupportThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StaffSupportMessage_senderId_fkey') THEN
    ALTER TABLE "StaffSupportMessage" ADD CONSTRAINT "StaffSupportMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
