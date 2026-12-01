-- Drop legacy stock columns from Product and ProductVariant tables
-- All roofing product profiles are pre-order and physical stock is tracked only in CoilInventory
ALTER TABLE "Product" DROP COLUMN IF EXISTS "stock";
ALTER TABLE "ProductVariant" DROP COLUMN IF EXISTS "stock";
