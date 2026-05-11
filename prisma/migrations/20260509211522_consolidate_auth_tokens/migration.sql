/*
  Warnings:

  - You are about to drop the column `jti` on the `refresh_tokens` table. All the data in the column will be lost.
  - You are about to drop the `sessions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "sessions" DROP CONSTRAINT "sessions_userId_fkey";

-- DropIndex
DROP INDEX "refresh_tokens_jti_idx";

-- DropIndex
DROP INDEX "refresh_tokens_jti_key";

-- AlterTable
ALTER TABLE "refresh_tokens" DROP COLUMN "jti",
ADD COLUMN     "ipAddress" TEXT,
ADD COLUMN     "userAgent" TEXT;

-- DropTable
DROP TABLE "sessions";
