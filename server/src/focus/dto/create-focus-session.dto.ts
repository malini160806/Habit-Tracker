import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Min } from 'class-validator';

const TYPES = ['focus', 'short-break', 'long-break'];

export class CreateFocusSessionDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty({ enum: TYPES }) @IsIn(TYPES) type!: string;
  @ApiProperty() @IsInt() @Min(1) durationMinutes!: number;
  @ApiProperty() @IsISO8601() startedAt!: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() endedAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() completed?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsUUID() linkedTaskId?: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() pausedAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) pausedAccumSeconds?: number;
}
