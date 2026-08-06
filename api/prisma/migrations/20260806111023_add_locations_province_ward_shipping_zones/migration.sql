-- ============================================================
-- Migration: add_locations_province_ward_shipping_zones
-- Idempotent version — dùng IF NOT EXISTS để tránh lỗi khi
-- một phần migration đã được apply từ lần thử trước.
-- ============================================================

-- Step 1: Create payments table (IF NOT EXISTS = idempotent)
CREATE TABLE IF NOT EXISTS "payments" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "method" TEXT NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "amount" DECIMAL(10,2) NOT NULL,
    "qrCode" TEXT,
    "sepayReference" TEXT,
    "transactionData" JSONB,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- Step 2: AlterEnum PaymentStatus
-- Chỉ thực hiện nếu chưa có variant ORPHANED
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum e
        JOIN pg_type t ON e.enumtypid = t.oid
        WHERE t.typname = 'PaymentStatus' AND e.enumlabel = 'ORPHANED'
    ) THEN
        CREATE TYPE "PaymentStatus_new" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'ORPHANED');
        -- Drop defaults trước khi ALTER TYPE (PostgreSQL yêu cầu)
        ALTER TABLE "orders" ALTER COLUMN "paymentStatus" DROP DEFAULT;
        ALTER TABLE "payments" ALTER COLUMN "status" DROP DEFAULT;
        -- Migrate data
        ALTER TABLE "orders" ALTER COLUMN "paymentStatus" TYPE "PaymentStatus_new" USING ("paymentStatus"::text::"PaymentStatus_new");
        ALTER TABLE "payments" ALTER COLUMN "status" TYPE "PaymentStatus_new" USING ("status"::text::"PaymentStatus_new");
        -- Swap enum types
        ALTER TYPE "PaymentStatus" RENAME TO "PaymentStatus_old";
        ALTER TYPE "PaymentStatus_new" RENAME TO "PaymentStatus";
        DROP TYPE "PaymentStatus_old";
        -- Restore defaults
        ALTER TABLE "orders" ALTER COLUMN "paymentStatus" SET DEFAULT 'PENDING';
        ALTER TABLE "payments" ALTER COLUMN "status" SET DEFAULT 'PENDING';
    END IF;
END $$;


-- Step 3: Add CancelReason enum if not exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CancelReason') THEN
        CREATE TYPE "CancelReason" AS ENUM ('CUSTOMER_CANCELLED', 'PAYMENT_EXPIRED', 'ADMIN_CANCELLED');
    END IF;
END $$;

-- Step 4: AlterTable addresses — thêm name + structured location fields
ALTER TABLE "addresses"
ADD COLUMN IF NOT EXISTS "name" TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS "province_code" TEXT,
ADD COLUMN IF NOT EXISTS "province_name" TEXT,
ADD COLUMN IF NOT EXISTS "ward_code" TEXT,
ADD COLUMN IF NOT EXISTS "ward_name" TEXT;

-- Drop tạm default sau khi thêm column (schema không có default)
ALTER TABLE "addresses" ALTER COLUMN "name" DROP DEFAULT;

-- Step 5: AlterTable orders — thêm cancel/payment fields
ALTER TABLE "orders"
ADD COLUMN IF NOT EXISTS "cancelReason" "CancelReason",
ADD COLUMN IF NOT EXISTS "cancelTokenHash" TEXT,
ADD COLUMN IF NOT EXISTS "paymentExpiresAt" TIMESTAMP(3);

-- Step 6: AlterTable products — make description nullable
ALTER TABLE "products"
ALTER COLUMN "description" DROP NOT NULL,
ALTER COLUMN "descriptionHtml" DROP NOT NULL;

-- Step 7: CreateTable provinces
CREATE TABLE IF NOT EXISTS "provinces" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "name_en" TEXT,
    "full_name" TEXT NOT NULL,
    "full_name_en" TEXT,
    "code_name" TEXT,

    CONSTRAINT "provinces_pkey" PRIMARY KEY ("code")
);

-- Step 8: CreateTable wards
CREATE TABLE IF NOT EXISTS "wards" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "name_en" TEXT,
    "full_name" TEXT,
    "full_name_en" TEXT,
    "code_name" TEXT,
    "province_code" TEXT NOT NULL,

    CONSTRAINT "wards_pkey" PRIMARY KEY ("code")
);

-- Step 9: CreateTable shipping_zones
CREATE TABLE IF NOT EXISTS "shipping_zones" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_zones_pkey" PRIMARY KEY ("id")
);

-- Step 10: CreateTable shipping_zone_locations
CREATE TABLE IF NOT EXISTS "shipping_zone_locations" (
    "id" UUID NOT NULL,
    "zoneId" UUID NOT NULL,
    "province_code" TEXT NOT NULL,

    CONSTRAINT "shipping_zone_locations_pkey" PRIMARY KEY ("id")
);

-- Step 11: CreateTable shipping_zone_rates
CREATE TABLE IF NOT EXISTS "shipping_zone_rates" (
    "id" UUID NOT NULL,
    "zoneId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "freeShippingThreshold" DECIMAL(10,2),
    "minWeight" DECIMAL(10,3),
    "maxWeight" DECIMAL(10,3),
    "estimatedDays" INTEGER,
    "estimatedDaysMax" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_zone_rates_pkey" PRIMARY KEY ("id")
);

-- ============================================================
-- Indexes (IF NOT EXISTS = idempotent)
-- ============================================================

CREATE UNIQUE INDEX IF NOT EXISTS "payments_sepayReference_key" ON "payments"("sepayReference");
CREATE INDEX IF NOT EXISTS "payments_orderId_idx" ON "payments"("orderId");
CREATE INDEX IF NOT EXISTS "payments_sepayReference_idx" ON "payments"("sepayReference");

CREATE INDEX IF NOT EXISTS "wards_province_code_idx" ON "wards"("province_code");

CREATE INDEX IF NOT EXISTS "shipping_zones_isActive_idx" ON "shipping_zones"("isActive");
CREATE INDEX IF NOT EXISTS "shipping_zones_position_idx" ON "shipping_zones"("position");

CREATE INDEX IF NOT EXISTS "shipping_zone_locations_zoneId_idx" ON "shipping_zone_locations"("zoneId");
CREATE UNIQUE INDEX IF NOT EXISTS "shipping_zone_locations_province_code_key" ON "shipping_zone_locations"("province_code");

CREATE INDEX IF NOT EXISTS "shipping_zone_rates_zoneId_idx" ON "shipping_zone_rates"("zoneId");
CREATE INDEX IF NOT EXISTS "shipping_zone_rates_isActive_idx" ON "shipping_zone_rates"("isActive");

CREATE INDEX IF NOT EXISTS "addresses_province_code_idx" ON "addresses"("province_code");

-- ============================================================
-- Foreign Keys (chỉ thêm nếu chưa tồn tại)
-- ============================================================

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_couponId_fkey') THEN
        ALTER TABLE "orders" ADD CONSTRAINT "orders_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "coupons"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_orderId_fkey') THEN
        ALTER TABLE "payments" ADD CONSTRAINT "payments_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wards_province_code_fkey') THEN
        ALTER TABLE "wards" ADD CONSTRAINT "wards_province_code_fkey" FOREIGN KEY ("province_code") REFERENCES "provinces"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'addresses_province_code_fkey') THEN
        ALTER TABLE "addresses" ADD CONSTRAINT "addresses_province_code_fkey" FOREIGN KEY ("province_code") REFERENCES "provinces"("code") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'coupon_usages_orderId_fkey') THEN
        ALTER TABLE "coupon_usages" ADD CONSTRAINT "coupon_usages_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shipping_zone_locations_zoneId_fkey') THEN
        ALTER TABLE "shipping_zone_locations" ADD CONSTRAINT "shipping_zone_locations_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "shipping_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shipping_zone_locations_province_code_fkey') THEN
        ALTER TABLE "shipping_zone_locations" ADD CONSTRAINT "shipping_zone_locations_province_code_fkey" FOREIGN KEY ("province_code") REFERENCES "provinces"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shipping_zone_rates_zoneId_fkey') THEN
        ALTER TABLE "shipping_zone_rates" ADD CONSTRAINT "shipping_zone_rates_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "shipping_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
