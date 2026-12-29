/*
  Warnings:

  - A unique constraint covering the columns `[shareId]` on the table `ImageAsset` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[shareId]` on the table `Video` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "ImageAsset" ADD COLUMN     "shareId" TEXT;

-- AlterTable
ALTER TABLE "Video" ADD COLUMN     "shareId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "ImageAsset_shareId_key" ON "ImageAsset"("shareId");

-- CreateIndex
CREATE UNIQUE INDEX "Video_shareId_key" ON "Video"("shareId");
