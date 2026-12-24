import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { VocabService } from './vocab.service.js';
import { CreateVocabWordDto } from './dto/create-vocab-word.dto.js';
import { UpdateVocabWordDto } from './dto/update-vocab-word.dto.js';

@ApiTags('vocab')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('vocab')
export class VocabController {
  constructor(private readonly vocabService: VocabService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.vocabService.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateVocabWordDto) {
    return this.vocabService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateVocabWordDto) {
    return this.vocabService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.vocabService.remove(user.id, id);
  }
}
