-- AlterTable
ALTER TABLE "Product" ADD COLUMN "stock" INTEGER NOT NULL DEFAULT 0;

-- Existing products were sellable before stock existed: keep them in stock
UPDATE "Product" SET "stock" = 10;
