BEGIN;

-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "prep_minutes" INTEGER NOT NULL DEFAULT 10;

-- CreateTable
CREATE TABLE "service_slots" (
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "capacity" INTEGER NOT NULL,

    CONSTRAINT "service_slots_pkey" PRIMARY KEY ("starts_at")
);

-- CreateTable
CREATE TABLE "daily_limits" (
    "product_slug" TEXT NOT NULL,
    "local_date" DATE NOT NULL,
    "capacity" INTEGER NOT NULL,

    CONSTRAINT "daily_limits_pkey" PRIMARY KEY ("local_date","product_slug")
);

-- CreateTable
CREATE TABLE "quotes" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "selection" JSONB NOT NULL,
    "snapshot" JSONB NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "quotes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quotes_expires_at_idx" ON "quotes"("expires_at");

-- CreateIndex
CREATE INDEX "quotes_session_id_idx" ON "quotes"("session_id");

-- AddForeignKey
ALTER TABLE "daily_limits" ADD CONSTRAINT "daily_limits_product_slug_fkey" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "store_settings" ADD CONSTRAINT "prep_duration" CHECK ("prep_minutes" BETWEEN 1 AND 120);
ALTER TABLE "daily_limits" ADD CONSTRAINT "daily_capacity" CHECK ("capacity" >= 0);
ALTER TABLE "service_slots" ADD CONSTRAINT "hourly_capacity" CHECK ("capacity" >= 0),
  ADD CONSTRAINT "kitchen_hour" CHECK (
    date_trunc('hour', "starts_at" AT TIME ZONE 'UTC') = ("starts_at" AT TIME ZONE 'UTC')
    AND "ends_at" = "starts_at" + INTERVAL '1 hour'
  );

COMMIT;
