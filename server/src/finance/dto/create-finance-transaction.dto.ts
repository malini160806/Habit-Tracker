import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';

const TYPES = ['income', 'expense', 'savings'];
const INTERVALS = ['weekly', 'monthly', 'yearly'];

export class CreateFinanceTransactionDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty({ enum: TYPES }) @IsIn(TYPES) type!: string;
  @ApiProperty() @IsNumber() amount!: number;
  @ApiProperty() @IsString() currency!: string;
  @ApiProperty() @IsString() category!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() note?: string;
  @ApiProperty() @IsString() date!: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() recurring?: boolean;
  @ApiPropertyOptional({ enum: INTERVALS }) @IsOptional() @IsIn(INTERVALS) recurrenceInterval?: string;
}
