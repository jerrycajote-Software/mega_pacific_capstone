-- Add performance indexes on core tables and optional audit foreign keys on Order and ErrorReport

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Address_userId_idx" ON "Address"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CoilInventoryLog_coilId_createdAt_idx" ON "CoilInventoryLog"("coilId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CoilInventoryLog_orderId_idx" ON "CoilInventoryLog"("orderId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ErrorReport_resolvedById_idx" ON "ErrorReport"("resolvedById");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Inquiry_customerId_status_idx" ON "Inquiry"("customerId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "InventoryLog_productId_idx" ON "InventoryLog"("productId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_inquiryId_createdAt_idx" ON "Message"("inquiryId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Order_paymentStatus_idx" ON "Order"("paymentStatus");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Order_balanceConfirmedById_idx" ON "Order"("balanceConfirmedById");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "OrderItem_productId_idx" ON "OrderItem"("productId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "OrderItem_variantId_idx" ON "OrderItem"("variantId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Product_isActive_type_idx" ON "Product"("isActive", "type");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ProductVariant_productId_idx" ON "ProductVariant"("productId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Refund_userId_idx" ON "Refund"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Refund_status_createdAt_idx" ON "Refund"("status", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Review_productId_idx" ON "Review"("productId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Review_userId_idx" ON "Review"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Review_orderId_idx" ON "Review"("orderId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "User_role_status_idx" ON "User"("role", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserSession_userId_isActive_idx" ON "UserSession"("userId", "isActive");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Order_balanceConfirmedById_fkey') THEN
    ALTER TABLE "Order" ADD CONSTRAINT "Order_balanceConfirmedById_fkey" FOREIGN KEY ("balanceConfirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ErrorReport_resolvedById_fkey') THEN
    ALTER TABLE "ErrorReport" ADD CONSTRAINT "ErrorReport_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
