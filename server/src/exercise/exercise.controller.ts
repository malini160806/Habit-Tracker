import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { ExerciseService } from './exercise.service.js';
import { CreateExerciseLogDto } from './dto/create-exercise-log.dto.js';

@ApiTags('exercise')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('exercise')
export class ExerciseController {
  constructor(private readonly exerciseService: ExerciseService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.exerciseService.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateExerciseLogDto) {
    return this.exerciseService.create(user.id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.exerciseService.remove(user.id, id);
  }
}
