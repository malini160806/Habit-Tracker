import { Module } from '@nestjs/common';
import { FreelanceController } from './freelance.controller.js';
import { FreelanceClientService } from './freelance-client.service.js';
import { FreelanceProjectService } from './freelance-project.service.js';

@Module({
  controllers: [FreelanceController],
  providers: [FreelanceClientService, FreelanceProjectService],
})
export class FreelanceModule {}
