import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { SyncService } from './sync.service.js';
import { PushRequestDto } from './dto/push.dto.js';
import { PullQueryDto, BootstrapQueryDto, BootstrapBodyDto } from './dto/pull-query.dto.js';

@ApiTags('sync')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('push')
  push(@CurrentUser() user: AuthenticatedUser, @Body() dto: PushRequestDto) {
    return this.syncService.push(user.id, dto);
  }

  @Get('pull')
  pull(@CurrentUser() user: AuthenticatedUser, @Query() query: PullQueryDto) {
    return this.syncService.pull(user.id, query.cursor ?? 0, query.limit ?? 200);
  }

  @Post('bootstrap')
  bootstrap(@CurrentUser() user: AuthenticatedUser, @Query() query: BootstrapQueryDto, @Body() body: BootstrapBodyDto) {
    return this.syncService.bootstrap(user.id, body.deviceId, query.entityType, query.skip ?? 0, query.take ?? 200, query.cursor);
  }

  @Get('status')
  status(@CurrentUser() user: AuthenticatedUser) {
    return this.syncService.status(user.id);
  }
}
