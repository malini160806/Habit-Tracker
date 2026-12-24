import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { FocusService } from './focus.service.js';
import { CreateFocusSessionDto } from './dto/create-focus-session.dto.js';
import { UpdateFocusSessionDto } from './dto/update-focus-session.dto.js';

@ApiTags('focus')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('focus')
export class FocusController {
  constructor(private readonly focusService: FocusService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.focusService.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateFocusSessionDto) {
    return this.focusService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateFocusSessionDto) {
    return this.focusService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.focusService.remove(user.id, id);
  }
}
