import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { SleepService } from './sleep.service.js';
import { CreateSleepLogDto } from './dto/create-sleep-log.dto.js';
import { UpdateSleepLogDto } from './dto/update-sleep-log.dto.js';

@ApiTags('sleep')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('sleep')
export class SleepController {
  constructor(private readonly sleepService: SleepService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.sleepService.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateSleepLogDto) {
    return this.sleepService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateSleepLogDto) {
    return this.sleepService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.sleepService.remove(user.id, id);
  }
}
