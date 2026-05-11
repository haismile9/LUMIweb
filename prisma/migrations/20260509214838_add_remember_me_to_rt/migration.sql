-- AlterTable
ALTER TABLE "refresh_tokens" ADD COLUMN     "isRemembered" BOOLEAN NOT NULL DEFAULT false;
