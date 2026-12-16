BEGIN;

-- Preserve each resolution and deduplicate only outstanding incidents.
CREATE UNIQUE INDEX "payment_cases_open_key"
  ON "payment_cases" ("reference", "transaction_id", "kind")
  WHERE "resolved_at" IS NULL;
DROP INDEX "payment_cases_reference_transaction_id_kind_key";

COMMIT;
