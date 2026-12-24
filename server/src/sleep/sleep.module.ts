import { Module } from '@nestjs/common';
import { SleepController } from './sleep.controller.js';
import { SleepService } from './sleep.service.js';

@Module({
  controllers: [SleepController],
  providers: [SleepService],
})
export class SleepModule {}
