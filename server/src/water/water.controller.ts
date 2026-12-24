import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { WaterService } from './water.service.js';
import { CreateWaterLogDto } from './dto/create-water-log.dto.js';

@ApiTags('water')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('water')
export class WaterController {
  constructor(private readonly waterService: WaterService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.waterService.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateWaterLogDto) {
    return this.waterService.create(user.id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.waterService.remove(user.id, id);
  }
}
