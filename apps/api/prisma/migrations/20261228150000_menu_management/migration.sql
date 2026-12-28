ALTER TABLE "products" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "archived_at" TIMESTAMPTZ(3);
UPDATE "products" SET "position" = CASE "slug"
  WHEN 'margherita' THEN 1 WHEN 'matah' THEN 2 WHEN 'pedas' THEN 3 WHEN 'bianca' THEN 4 ELSE 0 END;
-- Receipts and quotas keep pointing at a removed pizza. The builder itself can never be removed.
ALTER TABLE "products" ADD CONSTRAINT "builder_stays" CHECK ("slug" <> 'racik' OR "archived_at" IS NULL);
