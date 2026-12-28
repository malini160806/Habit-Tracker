import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { XpModule } from './common/xp/xp.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { HabitsModule } from './habits/habits.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { GoalsModule } from './goals/goals.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { JournalModule } from './journal/journal.module.js';
import { NotesModule } from './notes/notes.module.js';
import { CalendarNotesModule } from './calendar-notes/calendar-notes.module.js';
import { BooksModule } from './books/books.module.js';
import { VocabModule } from './vocab/vocab.module.js';
import { WaterModule } from './water/water.module.js';
import { SleepModule } from './sleep/sleep.module.js';
import { ExerciseModule } from './exercise/exercise.module.js';
import { WellnessModule } from './wellness/wellness.module.js';
import { FocusModule } from './focus/focus.module.js';
import { DsaModule } from './dsa/dsa.module.js';
import { PlacementModule } from './placement/placement.module.js';
import { FreelanceModule } from './freelance/freelance.module.js';
import { FinanceModule } from './finance/finance.module.js';
import { AchievementsModule } from './achievements/achievements.module.js';
import { VisionboardModule } from './visionboard/visionboard.module.js';
import { SyncModule } from './sync/sync.module.js';

// Production limit is always 120 req/min per client IP — untouched regardless of env.
// A higher limit applies ONLY when BOTH `NODE_ENV=test` AND `THROTTLE_LIMIT_TEST` are
// explicitly set — two independent conditions, neither of which Render's production
// environment sets, so this can never silently weaken the deployed limit. This exists
// because running the full Playwright cross-device suite (two simulated devices,
// each with its own sync cycles — bootstrap alone fans out across 21 entity types)
// back-to-back from one local machine legitimately bursts past 120 req/min in a way a
// real multi-device user doesn't; the fix is a test-only override, not a relaxed
// production default.
const THROTTLE_LIMIT =
  process.env.NODE_ENV === 'test' && process.env.THROTTLE_LIMIT_TEST
    ? Number(process.env.THROTTLE_LIMIT_TEST)
    : 120;

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: THROTTLE_LIMIT }]),
    PrismaModule,
    XpModule,
    AuthModule,
    UsersModule,
    HabitsModule,
    TasksModule,
    GoalsModule,
    ProjectsModule,
    JournalModule,
    NotesModule,
    CalendarNotesModule,
    BooksModule,
    VocabModule,
    WaterModule,
    SleepModule,
    ExerciseModule,
    WellnessModule,
    FocusModule,
    DsaModule,
    PlacementModule,
    FreelanceModule,
    FinanceModule,
    AchievementsModule,
    VisionboardModule,
    SyncModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
