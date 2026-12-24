import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { VisionBoardService } from './vision-board.service.js';
import { VisionCardService } from './vision-card.service.js';
import { CreateVisionBoardDto } from './dto/create-vision-board.dto.js';
import { UpdateVisionBoardDto } from './dto/update-vision-board.dto.js';
import { CreateVisionCardDto } from './dto/create-vision-card.dto.js';
import { UpdateVisionCardDto } from './dto/update-vision-card.dto.js';

@ApiTags('vision-board')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('vision-board')
export class VisionBoardController {
  constructor(
    private readonly boards: VisionBoardService,
    private readonly cards: VisionCardService,
  ) {}

  @Get('boards')
  findAllBoards(@CurrentUser() user: AuthenticatedUser) {
    return this.boards.findAll(user.id);
  }

  @Post('boards')
  createBoard(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateVisionBoardDto) {
    return this.boards.create(user.id, dto);
  }

  @Patch('boards/:id')
  updateBoard(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateVisionBoardDto) {
    return this.boards.update(user.id, id, dto);
  }

  @Delete('boards/:id')
  removeBoard(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.boards.remove(user.id, id);
  }

  @Get('cards')
  findAllCards(@CurrentUser() user: AuthenticatedUser) {
    return this.cards.findAll(user.id);
  }

  @Post('cards')
  createCard(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateVisionCardDto) {
    return this.cards.create(user.id, dto);
  }

  @Patch('cards/:id')
  updateCard(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateVisionCardDto) {
    return this.cards.update(user.id, id, dto);
  }

  @Delete('cards/:id')
  removeCard(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.cards.remove(user.id, id);
  }
}
