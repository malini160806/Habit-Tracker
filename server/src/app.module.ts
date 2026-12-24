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

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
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
