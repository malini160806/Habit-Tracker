import { Module } from '@nestjs/common';
import { CalendarNotesController } from './calendar-notes.controller.js';
import { CalendarNotesService } from './calendar-notes.service.js';

@Module({
  controllers: [CalendarNotesController],
  providers: [CalendarNotesService],
})
export class CalendarNotesModule {}
