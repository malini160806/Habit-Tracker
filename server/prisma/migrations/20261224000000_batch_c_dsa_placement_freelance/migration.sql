-- AlterTable
ALTER TABLE "dsa_problems" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "placement_applications" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "freelance_clients" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "freelance_projects" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "dsa_problems_userId_deletedAt_idx" ON "dsa_problems"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "placement_applications_userId_deletedAt_idx" ON "placement_applications"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "freelance_clients_userId_deletedAt_idx" ON "freelance_clients"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "freelance_projects_userId_deletedAt_idx" ON "freelance_projects"("userId", "deletedAt");

