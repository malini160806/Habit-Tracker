import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateExerciseLogDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() date!: string;
  @ApiProperty() @IsString() type!: string;
  @ApiProperty() @IsInt() @Min(1) durationMinutes!: number;
}
