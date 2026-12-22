import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsIn, IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';

// Must mirror the client's GoalCategory union exactly (client/src/lib/db/types.ts).
const CATEGORIES = ['health', 'career', 'education', 'money', 'mind', 'personal-growth', 'relationships', 'travel', 'spirituality', 'creativity'];
const TIMEFRAMES = ['yearly', 'quarterly', 'monthly', 'weekly', 'daily'];
const PRIORITIES = ['low', 'medium', 'high'];

export class CreateGoalDto {
  // Optional client-supplied id — mirrors CreateHabitDto (idempotent migration/sync upserts).
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() title!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty({ enum: CATEGORIES }) @IsIn(CATEGORIES) category!: string;
  @ApiProperty({ enum: TIMEFRAMES }) @IsIn(TIMEFRAMES) timeframe!: string;
  @ApiProperty() @IsNumber() year!: number;
  @ApiProperty() @IsNumber() targetValue!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() currentValue?: number;
  @ApiProperty() @IsString() unit!: string;
  @ApiProperty() @IsString() startDate!: string;
  @ApiProperty() @IsString() deadline!: string;
  @ApiPropertyOptional({ enum: PRIORITIES }) @IsOptional() @IsIn(PRIORITIES) priority?: string;
  @ApiPropertyOptional({ type: [Object] }) @IsOptional() @IsArray() milestones?: Record<string, unknown>[];
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) linkedHabitIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() archived?: boolean;
}
