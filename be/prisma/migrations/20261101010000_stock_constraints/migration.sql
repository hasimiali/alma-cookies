ALTER TABLE "StockEntry" ADD CONSTRAINT "StockEntry_positive_quantity" CHECK ("quantity" > 0);
ALTER TABLE "StockEntry" ADD CONSTRAINT "StockEntry_nonnegative_cost" CHECK ("totalCost" >= 0);
ALTER TABLE "StockEntry" ADD CONSTRAINT "StockEntry_supplier_kind" CHECK (
  ("kind" = 'RECEIPT' AND "supplierId" IS NOT NULL) OR
  ("kind" = 'OPENING' AND "supplierId" IS NULL)
);
ALTER TABLE "StockEntry" ADD CONSTRAINT "StockEntry_expiry" CHECK ("expiresAt" IS NULL OR "expiresAt" >= "occurredAt");
ALTER TABLE "Unit" ADD CONSTRAINT "Unit_base_dimension" CHECK (
  ("code" = 'g' AND "dimension" = 'MASS') OR
  ("code" = 'pcs' AND "dimension" = 'COUNT')
);
