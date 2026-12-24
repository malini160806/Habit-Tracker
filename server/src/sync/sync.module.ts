import { Global, Module } from '@nestjs/common';
import { SyncController } from './sync.controller.js';
import { SyncService } from './sync.service.js';
import { SyncChangeService } from './sync-change.service.js';
import { XpModule } from '../common/xp/xp.module.js';
import { AchievementsModule } from '../achievements/achievements.module.js';

// Global so HabitsModule/TasksModule can inject SyncChangeService without a direct
// module-to-module dependency on SyncModule (avoids a circular import).
@Global()
@Module({
  imports: [XpModule, AchievementsModule],
  controllers: [SyncController],
  providers: [SyncService, SyncChangeService],
  exports: [SyncChangeService],
})
export class SyncModule {}
