-- AlterTable
ALTER TABLE "water_logs" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "sleep_logs" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "exercise_logs" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "wellness_logs" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "focus_sessions" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "water_logs_userId_deletedAt_idx" ON "water_logs"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "sleep_logs_userId_deletedAt_idx" ON "sleep_logs"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "exercise_logs_userId_deletedAt_idx" ON "exercise_logs"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "wellness_logs_userId_deletedAt_idx" ON "wellness_logs"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "focus_sessions_userId_deletedAt_idx" ON "focus_sessions"("userId", "deletedAt");

