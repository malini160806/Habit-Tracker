import { Module } from '@nestjs/common';
import { VocabController } from './vocab.controller.js';
import { VocabService } from './vocab.service.js';

@Module({
  controllers: [VocabController],
  providers: [VocabService],
})
export class VocabModule {}
