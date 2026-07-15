-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "quoteOnly" BOOLEAN NOT NULL DEFAULT false;

-- Les prestations de teintage passent en « sur devis » (pas de réservation directe)
UPDATE "Service" SET "quoteOnly" = true WHERE "name" LIKE 'Teintage%';

-- CreateTable
CREATE TABLE "QuoteRequest" (
    "id" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "categoryLabel" TEXT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "makeModel" TEXT,
    "message" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuoteRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuoteRequest_status_idx" ON "QuoteRequest"("status");
