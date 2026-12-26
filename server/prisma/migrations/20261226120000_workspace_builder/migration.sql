-- CreateTable
CREATE TABLE "workspace_sections" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "icon" TEXT,
    "color" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "collapsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hiddenAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "workspace_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "module_definitions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sectionId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "fields" JSONB NOT NULL DEFAULT '[]',
    "views" JSONB NOT NULL DEFAULT '[]',
    "defaultViewId" TEXT NOT NULL,
    "dashboardWidgets" JSONB NOT NULL DEFAULT '[]',
    "showOnDashboard" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hiddenAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "module_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "module_records" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "module_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "workspace_sections_userId_idx" ON "workspace_sections"("userId");

-- CreateIndex
CREATE INDEX "workspace_sections_userId_deletedAt_idx" ON "workspace_sections"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "module_definitions_userId_idx" ON "module_definitions"("userId");

-- CreateIndex
CREATE INDEX "module_definitions_userId_deletedAt_idx" ON "module_definitions"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "module_definitions_sectionId_idx" ON "module_definitions"("sectionId");

-- CreateIndex
CREATE INDEX "module_records_userId_idx" ON "module_records"("userId");

-- CreateIndex
CREATE INDEX "module_records_moduleId_idx" ON "module_records"("moduleId");

-- CreateIndex
CREATE INDEX "module_records_moduleId_deletedAt_idx" ON "module_records"("moduleId", "deletedAt");

-- AddForeignKey
ALTER TABLE "workspace_sections" ADD CONSTRAINT "workspace_sections_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "module_definitions" ADD CONSTRAINT "module_definitions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "module_definitions" ADD CONSTRAINT "module_definitions_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "workspace_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "module_records" ADD CONSTRAINT "module_records_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "module_records" ADD CONSTRAINT "module_records_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "module_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

