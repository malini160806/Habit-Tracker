import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { AchievementsService } from './achievements.service.js';

@ApiTags('achievements')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('achievements')
export class AchievementsController {
  constructor(private readonly achievementsService: AchievementsService) {}

  // Read-only — achievements are server-evaluated and unlocked from inside the sync
  // push transaction (see AchievementsService.evaluateAndUnlock), never created here.
  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.achievementsService.findAll(user.id);
  }
}
