-- AlterTable
ALTER TABLE "finance_transactions" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "vision_boards" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "background" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL DEFAULT 1,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "vision_boards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vision_cards" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "boardId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "content" TEXT,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "width" DOUBLE PRECISION NOT NULL,
    "height" DOUBLE PRECISION NOT NULL,
    "rotation" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "color" TEXT,
    "linkedGoalId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL DEFAULT 1,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "vision_cards_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vision_boards_userId_idx" ON "vision_boards"("userId");

-- CreateIndex
CREATE INDEX "vision_boards_userId_deletedAt_idx" ON "vision_boards"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "vision_cards_userId_idx" ON "vision_cards"("userId");

-- CreateIndex
CREATE INDEX "vision_cards_boardId_idx" ON "vision_cards"("boardId");

-- CreateIndex
CREATE INDEX "vision_cards_userId_deletedAt_idx" ON "vision_cards"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "finance_transactions_userId_deletedAt_idx" ON "finance_transactions"("userId", "deletedAt");

-- AddForeignKey
ALTER TABLE "vision_boards" ADD CONSTRAINT "vision_boards_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vision_cards" ADD CONSTRAINT "vision_cards_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vision_cards" ADD CONSTRAINT "vision_cards_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "vision_boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

