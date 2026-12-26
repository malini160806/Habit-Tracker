import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Min,
} from 'class-validator';

// Mirrors the client's LearningStatus union exactly (client/src/lib/db/types.ts).
// 'proficient' is a legacy value every pre-existing Dexie row may still carry —
// accepted here too so a sync payload for an old row never fails validation.
const STATUSES = ['not-started', 'in-progress', 'paused', 'completed', 'mastered', 'proficient'];
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const TARGET_FREQUENCIES = ['daily', 'weekly'];

export class CreateLearningTrackDto {
  // Optional client-supplied id — mirrors CreateGoalDto/CreateHabitDto (idempotent sync upserts).
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() topic!: string;
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() progressPct?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() icon?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() color?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() category?: string;
  @ApiPropertyOptional({ enum: DIFFICULTIES }) @IsOptional() @IsIn(DIFFICULTIES) difficulty?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() startDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() targetDate?: string;
  @ApiPropertyOptional({ enum: TARGET_FREQUENCIES }) @IsOptional() @IsIn(TARGET_FREQUENCIES) targetFrequency?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() targetAmount?: string;
  @ApiPropertyOptional({ type: [Object] }) @IsOptional() @IsArray() resources?: Record<string, unknown>[];
  @ApiPropertyOptional({ type: [Object] }) @IsOptional() @IsArray() milestones?: Record<string, unknown>[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() autoProgressFromMilestones?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) loggedMinutes?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() archived?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() pinned?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() sortOrder?: number;
}
