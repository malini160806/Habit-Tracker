import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { PlacementService } from './placement.service.js';
import { CreatePlacementApplicationDto } from './dto/create-placement-application.dto.js';
import { UpdatePlacementApplicationDto } from './dto/update-placement-application.dto.js';

@ApiTags('placement')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('placement')
export class PlacementController {
  constructor(private readonly placementService: PlacementService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.placementService.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreatePlacementApplicationDto) {
    return this.placementService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdatePlacementApplicationDto) {
    return this.placementService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.placementService.remove(user.id, id);
  }
}
