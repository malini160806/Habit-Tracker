import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { DsaService } from './dsa.service.js';
import { CreateDsaProblemDto } from './dto/create-dsa-problem.dto.js';
import { UpdateDsaProblemDto } from './dto/update-dsa-problem.dto.js';

@ApiTags('dsa')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('dsa')
export class DsaController {
  constructor(private readonly dsaService: DsaService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.dsaService.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateDsaProblemDto) {
    return this.dsaService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateDsaProblemDto) {
    return this.dsaService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.dsaService.remove(user.id, id);
  }
}
