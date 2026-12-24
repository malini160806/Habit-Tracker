import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsIn, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

const STATUSES = ['planning', 'in-progress', 'review', 'completed', 'cancelled'];

export class CreateFreelanceProjectDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsUUID() clientId!: string;
  @ApiProperty() @IsString() title!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() requirements?: string;
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() deadline?: string;
  @ApiPropertyOptional({ type: [Object] }) @IsOptional() @IsArray() milestones?: Record<string, unknown>[];
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) totalAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) amountPaid?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() currency?: string;
}
