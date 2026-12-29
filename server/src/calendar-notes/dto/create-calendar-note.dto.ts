import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID, Matches } from 'class-validator';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

export class CreateCalendarNoteDto {
  // Optional client-supplied id — mirrors CreateProjectDto (idempotent sync upserts).
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() title!: string;
  @ApiProperty({ description: 'yyyy-MM-dd' }) @Matches(DATE_RE) date!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional({ description: 'HH:mm' }) @IsOptional() @Matches(TIME_RE) time?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() color?: string;
  @ApiPropertyOptional({ description: 'HH:mm' }) @IsOptional() @Matches(TIME_RE) reminder?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() pinned?: boolean;
  @ApiPropertyOptional({ description: '"day" (tied to this date) or "week" (My Week weekly note; date holds that week\'s Monday)', enum: ['day', 'week'] })
  @IsOptional() @IsIn(['day', 'week']) scope?: string;
}
