-- Demande de disponibilité (samedi) vs devis (teintage)
ALTER TABLE "QuoteRequest" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'DEVIS';
ALTER TABLE "QuoteRequest" ADD COLUMN "preferredDate" TEXT;
