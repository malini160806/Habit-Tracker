import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      // Default interactive-transaction timeout is 5s, which some sync mutations can
      // legitimately exceed (habit lookup + completion create + XP award + all-habits
      // bonus check = several sequential round-trips) — especially on a slow/cold-
      // starting connection. Raised generously rather than restructuring the atomic
      // unit of work; see P2028 "Transaction not found" if this regresses.
      transactionOptions: { timeout: 20_000, maxWait: 10_000 },
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
