BEGIN;

-- CreateEnum
CREATE TYPE "SnapState" AS ENUM ('NONE', 'CREATING', 'OPEN', 'UNKNOWN', 'CLOSED');

-- CreateEnum
CREATE TYPE "RefundState" AS ENUM ('REQUESTED', 'APPROVED', 'SUBMITTED', 'MANUAL', 'REVIEW', 'CONFIRMED');

-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE 'AWAITING_ACCEPTANCE';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PaymentStatus" ADD VALUE 'PAID';
ALTER TYPE "PaymentStatus" ADD VALUE 'FAILED';
ALTER TYPE "PaymentStatus" ADD VALUE 'REVIEW';
ALTER TYPE "PaymentStatus" ADD VALUE 'REFUND_PENDING';
ALTER TYPE "PaymentStatus" ADD VALUE 'REFUNDED';

-- AlterEnum
ALTER TYPE "ReservationStatus" ADD VALUE 'COMMITTED';

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "failures" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "last_check_at" TIMESTAMPTZ(3),
ADD COLUMN     "lease_id" TEXT,
ADD COLUMN     "lease_until" TIMESTAMPTZ(3),
ADD COLUMN     "merchant_id" TEXT,
ADD COLUMN     "next_check_at" TIMESTAMPTZ(3),
ADD COLUMN     "primary_id" TEXT,
ADD COLUMN     "reference" TEXT,
ADD COLUMN     "session_cipher" TEXT,
ADD COLUMN     "session_state" "SnapState" NOT NULL DEFAULT 'NONE';

-- CreateTable
CREATE TABLE "payment_attempts" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "channel" TEXT NOT NULL,
    "fraud" TEXT,
    "verified_at" TIMESTAMPTZ(3) NOT NULL,
    "paid_at" TIMESTAMPTZ(3),

    CONSTRAINT "payment_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_events" (
    "fingerprint" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "transaction_id" TEXT,
    "status" TEXT NOT NULL,
    "amount" TEXT NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL,
    "result" TEXT NOT NULL DEFAULT 'QUEUED',

    CONSTRAINT "payment_events_pkey" PRIMARY KEY ("fingerprint")
);

-- CreateTable
CREATE TABLE "payment_cases" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "resolved_at" TIMESTAMPTZ(3),
    "resolved_by" TEXT,
    "evidence" TEXT,

    CONSTRAINT "payment_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refunds" (
    "id" TEXT NOT NULL,
    "attempt_id" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "reason" TEXT NOT NULL,
    "requested_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "approved_by" TEXT,
    "approved_at" TIMESTAMPTZ(3),
    "sent_at" TIMESTAMPTZ(3),
    "confirmed_at" TIMESTAMPTZ(3),
    "evidence" TEXT,
    "state" "RefundState" NOT NULL DEFAULT 'REQUESTED',

    CONSTRAINT "refunds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payment_attempts_order_id_id_key" ON "payment_attempts"("order_id", "id");

-- CreateIndex
CREATE INDEX "payment_events_reference_result_idx" ON "payment_events"("reference", "result");

-- CreateIndex
CREATE INDEX "payment_cases_resolved_at_created_at_idx" ON "payment_cases"("resolved_at", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "payment_cases_reference_transaction_id_kind_key" ON "payment_cases"("reference", "transaction_id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "refunds_attempt_id_key" ON "refunds"("attempt_id");

-- CreateIndex
CREATE INDEX "refunds_state_created_at_idx" ON "refunds"("state", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "payments_reference_key" ON "payments"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "payments_primary_id_key" ON "payments"("primary_id");

-- CreateIndex
CREATE INDEX "payments_next_check_at_idx" ON "payments"("next_check_at");

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_primary_id_fkey" FOREIGN KEY ("order_id", "primary_id") REFERENCES "payment_attempts"("order_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "payments"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "payment_attempts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE payments ADD CHECK ((reference IS NULL) = (merchant_id IS NULL)),
  ADD CHECK ((session_state = 'OPEN') = (session_cipher IS NOT NULL));
ALTER TABLE payment_attempts ADD CHECK (amount > 0 AND amount <= 9007199254740991);
ALTER TABLE refunds ADD CHECK (amount > 0 AND amount <= 9007199254740991);
COMMIT;
