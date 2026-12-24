import { Module } from '@nestjs/common';
import { VisionBoardController } from './vision-board.controller.js';
import { VisionBoardService } from './vision-board.service.js';
import { VisionCardService } from './vision-card.service.js';

@Module({
  controllers: [VisionBoardController],
  providers: [VisionBoardService, VisionCardService],
})
export class VisionboardModule {}
