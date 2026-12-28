-- CreateTable
CREATE TABLE "calendar_notes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "time" TEXT,
    "color" TEXT NOT NULL DEFAULT '#B9A0F5',
    "reminder" TEXT,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "calendar_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "calendar_notes_userId_idx" ON "calendar_notes"("userId");

-- CreateIndex
CREATE INDEX "calendar_notes_userId_date_idx" ON "calendar_notes"("userId", "date");

-- CreateIndex
CREATE INDEX "calendar_notes_userId_deletedAt_idx" ON "calendar_notes"("userId", "deletedAt");

-- AddForeignKey
ALTER TABLE "calendar_notes" ADD CONSTRAINT "calendar_notes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

