import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types.js';
import { FinanceService } from './finance.service.js';
import { CreateFinanceTransactionDto } from './dto/create-finance-transaction.dto.js';
import { UpdateFinanceTransactionDto } from './dto/update-finance-transaction.dto.js';

@ApiTags('finance')
@ApiBearerAuth()
@UseGuards(JwtAccessGuard)
@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.financeService.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateFinanceTransactionDto) {
    return this.financeService.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateFinanceTransactionDto) {
    return this.financeService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.financeService.remove(user.id, id);
  }
}
