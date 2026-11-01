CREATE TABLE "Operation" (
  "id" TEXT NOT NULL,
  "requestId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "data" JSONB NOT NULL,
  "actorId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Operation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Operation_requestId_key" ON "Operation"("requestId");
CREATE INDEX "Operation_kind_createdAt_idx" ON "Operation"("kind", "createdAt");
CREATE TABLE "CatalogDocument" (
  "id" TEXT NOT NULL DEFAULT 'public',
  "data" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CatalogDocument_pkey" PRIMARY KEY ("id")
);
