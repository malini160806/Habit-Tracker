import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { HabitsService } from './habits.service.js';
import { CreateHabitDto } from './dto/create-habit.dto.js';
import { UpdateHabitDto } from './dto/update-habit.dto.js';
import { ToggleCompletionDto } from './dto/toggle-completion.dto.js';
import { BulkImportHabitsDto, BulkImportCompletionsDto } from './dto/bulk-import.dto.js';

@ApiTags('habits')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('habits')
export class HabitsController {
  constructor(private readonly habitsService: HabitsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser, @Query('includeArchived') includeArchived?: string) {
    return this.habitsService.findAll(user.id, includeArchived === 'true');
  }

  @Get('completions')
  completions(@CurrentUser() user: AuthenticatedUser, @Query('from') from: string, @Query('to') to: string) {
    return this.habitsService.completionsForRange(user.id, from, to);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateHabitDto) {
    return this.habitsService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateHabitDto) {
    return this.habitsService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.habitsService.remove(user.id, id);
  }

  @Post(':id/completions')
  toggleCompletion(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ToggleCompletionDto,
  ) {
    return this.habitsService.toggleCompletion(user.id, id, dto);
  }

  @Post('bulk-import')
  bulkImport(@CurrentUser() user: AuthenticatedUser, @Body() dto: BulkImportHabitsDto) {
    return this.habitsService.importHabits(user.id, dto);
  }

  @Post('completions/bulk-import')
  bulkImportCompletions(@CurrentUser() user: AuthenticatedUser, @Body() dto: BulkImportCompletionsDto) {
    return this.habitsService.importCompletions(user.id, dto);
  }
}
