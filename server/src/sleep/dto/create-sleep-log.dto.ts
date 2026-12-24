import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateSleepLogDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() date!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() bedtime?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() wakeTime?: string;
  @ApiProperty() @IsInt() @Min(0) durationMinutes!: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(5) quality?: number;
}
