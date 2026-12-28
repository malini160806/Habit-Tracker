import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { CalendarNotesService } from './calendar-notes.service.js';
import { CreateCalendarNoteDto } from './dto/create-calendar-note.dto.js';
import { UpdateCalendarNoteDto } from './dto/update-calendar-note.dto.js';

@ApiTags('calendar-notes')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('calendar-notes')
export class CalendarNotesController {
  constructor(private readonly calendarNotesService: CalendarNotesService) {}

  @Get()
  @ApiQuery({ name: 'from', required: false, description: 'yyyy-MM-dd — start of the visible range' })
  @ApiQuery({ name: 'to', required: false, description: 'yyyy-MM-dd — end of the visible range' })
  findAll(@CurrentUser() user: AuthenticatedUser, @Query('from') from?: string, @Query('to') to?: string) {
    return this.calendarNotesService.findAll(user.id, from, to);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateCalendarNoteDto) {
    return this.calendarNotesService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateCalendarNoteDto) {
    return this.calendarNotesService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.calendarNotesService.remove(user.id, id);
  }
}
