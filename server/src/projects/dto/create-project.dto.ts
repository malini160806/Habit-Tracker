import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

const STATUSES = ['planning', 'in-progress', 'review', 'done'];

export class CreateProjectDto {
  // Optional client-supplied id — mirrors CreateHabitDto (idempotent migration/sync upserts).
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() title!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty() @IsString() color!: string;
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() linkedGoalId?: string;
  @ApiPropertyOptional({ type: [Object] }) @IsOptional() @IsArray() tasks?: Record<string, unknown>[];
  @ApiPropertyOptional() @IsOptional() @IsString() deadline?: string;
}
