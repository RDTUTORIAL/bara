-- Accounts are created directly with a password. Letters and authenticator codes are gone.
DROP TABLE "account_tokens";
DROP TYPE "TokenKind";
ALTER TABLE "sessions" DROP COLUMN "reauthenticated_at";
ALTER TABLE "users"
  DROP COLUMN "verified_at",
  DROP COLUMN "second_factor",
  DROP COLUMN "last_step",
  ADD COLUMN "deleted_at" TIMESTAMP(3);
