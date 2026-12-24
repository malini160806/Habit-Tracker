-- AlterTable
ALTER TABLE "journal_entries" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "books" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "vocab_words" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "notes" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "journal_entries_userId_deletedAt_idx" ON "journal_entries"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "books_userId_deletedAt_idx" ON "books"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "vocab_words_userId_deletedAt_idx" ON "vocab_words"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "notes_userId_deletedAt_idx" ON "notes"("userId", "deletedAt");

