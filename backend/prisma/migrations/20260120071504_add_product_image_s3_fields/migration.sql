-- AlterTable
ALTER TABLE "product_images" ADD COLUMN     "blurhash" TEXT,
ADD COLUMN     "format" TEXT,
ADD COLUMN     "size" INTEGER,
ADD COLUMN     "thumbnailUrl" TEXT;
