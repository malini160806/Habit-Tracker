-- CreateTable
CREATE TABLE "learning_tracks" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'not-started',
    "progressPct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "notes" TEXT,
    "description" TEXT,
    "icon" TEXT,
    "color" TEXT,
    "category" TEXT,
    "difficulty" TEXT,
    "startDate" TEXT,
    "targetDate" TEXT,
    "targetFrequency" TEXT,
    "targetAmount" TEXT,
    "resources" JSONB NOT NULL DEFAULT '[]',
    "milestones" JSONB NOT NULL DEFAULT '[]',
    "autoProgressFromMilestones" BOOLEAN NOT NULL DEFAULT false,
    "loggedMinutes" INTEGER NOT NULL DEFAULT 0,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "learning_tracks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "learning_tracks_userId_idx" ON "learning_tracks"("userId");

-- CreateIndex
CREATE INDEX "learning_tracks_userId_deletedAt_idx" ON "learning_tracks"("userId", "deletedAt");

-- AddForeignKey
ALTER TABLE "learning_tracks" ADD CONSTRAINT "learning_tracks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

