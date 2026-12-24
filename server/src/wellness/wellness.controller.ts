import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { WellnessService } from './wellness.service.js';
import { CreateWellnessLogDto } from './dto/create-wellness-log.dto.js';
import { UpdateWellnessLogDto } from './dto/update-wellness-log.dto.js';

@ApiTags('wellness')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('wellness')
export class WellnessController {
  constructor(private readonly wellnessService: WellnessService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.wellnessService.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateWellnessLogDto) {
    return this.wellnessService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateWellnessLogDto) {
    return this.wellnessService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.wellnessService.remove(user.id, id);
  }
}
