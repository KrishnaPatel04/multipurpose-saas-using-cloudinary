-- AlterTable
ALTER TABLE "Video" ADD COLUMN     "userId" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "FreeTry" (
    "ipHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FreeTry_pkey" PRIMARY KEY ("ipHash")
);

-- CreateIndex
CREATE INDEX "Video_userId_idx" ON "Video"("userId");
