import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { TasksService } from './tasks.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { BulkImportTasksDto } from './dto/bulk-import-tasks.dto.js';

@ApiTags('tasks')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser, @Query('scheduledDate') scheduledDate?: string) {
    return this.tasksService.findAll(user.id, scheduledDate);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTaskDto) {
    return this.tasksService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.tasksService.remove(user.id, id);
  }

  @Post(':id/toggle-completion')
  toggleCompletion(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.tasksService.toggleCompletion(user.id, id);
  }

  @Post('bulk-import')
  bulkImport(@CurrentUser() user: AuthenticatedUser, @Body() dto: BulkImportTasksDto) {
    return this.tasksService.importTasks(user.id, dto);
  }
}
