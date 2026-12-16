BEGIN;

-- CreateEnum
CREATE TYPE "OptionKind" AS ENUM ('extra', 'base', 'cheese', 'topping');

-- CreateTable
CREATE TABLE "store_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "time_zone" TEXT NOT NULL DEFAULT 'Asia/Makassar',
    "opens_at_minute" INTEGER NOT NULL,
    "closes_at_minute" INTEGER NOT NULL,
    "paused" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "store_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "one_store" CHECK ("id" = 1),
    CONSTRAINT "store_hours" CHECK ("opens_at_minute" >= 0 AND "opens_at_minute" < "closes_at_minute" AND "closes_at_minute" <= 1440)
);

-- CreateTable
CREATE TABLE "products" (
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ingredients" TEXT NOT NULL,
    "filters" TEXT[] NOT NULL,
    "origins" TEXT[] NOT NULL,
    "image" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "products_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "variants" (
    "product_slug" TEXT NOT NULL,
    "size_cm" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,

    CONSTRAINT "variants_pkey" PRIMARY KEY ("product_slug","size_cm"),
    CONSTRAINT "variant_price" CHECK ("price" > 0),
    CONSTRAINT "variant_size" CHECK ("size_cm" = 28 OR ("size_cm" = 33 AND "product_slug" <> 'racik'))
);

-- CreateTable
CREATE TABLE "options" (
    "kind" "OptionKind" NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "image" TEXT,

    CONSTRAINT "options_pkey" PRIMARY KEY ("kind","code")
);

-- CreateTable
CREATE TABLE "product_options" (
    "product_slug" TEXT NOT NULL,
    "kind" "OptionKind" NOT NULL,
    "code" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "available" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "product_options_pkey" PRIMARY KEY ("product_slug","kind","code"),
    CONSTRAINT "option_price" CHECK ("price" >= 0),
    CONSTRAINT "option_compatibility" CHECK (("product_slug" = 'racik') = ("kind" <> 'extra'))
);

-- CreateTable
CREATE TABLE "delivery_zones" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fee" INTEGER NOT NULL,
    "min_minutes" INTEGER NOT NULL,
    "max_minutes" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "delivery_zones_pkey" PRIMARY KEY ("code"),
    CONSTRAINT "zone_fee" CHECK ("fee" >= 0),
    CONSTRAINT "zone_estimate" CHECK ("min_minutes" > 0 AND "max_minutes" >= "min_minutes")
);

-- CreateIndex
CREATE INDEX "product_options_kind_code_idx" ON "product_options"("kind", "code");

-- AddForeignKey
ALTER TABLE "variants" ADD CONSTRAINT "variants_product_slug_fkey" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_options" ADD CONSTRAINT "product_options_product_slug_fkey" FOREIGN KEY ("product_slug") REFERENCES "products"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_options" ADD CONSTRAINT "product_options_kind_code_fkey" FOREIGN KEY ("kind", "code") REFERENCES "options"("kind", "code") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
