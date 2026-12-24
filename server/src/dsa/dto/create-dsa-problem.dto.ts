import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Min } from 'class-validator';

const DIFFICULTIES = ['easy', 'medium', 'hard'];

export class CreateDsaProblemDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() url?: string;
  @ApiProperty() @IsString() platform!: string;
  @ApiProperty({ enum: DIFFICULTIES }) @IsIn(DIFFICULTIES) difficulty!: string;
  @ApiProperty() @IsString() topic!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() pattern?: string;
  @ApiProperty() @IsString() language!: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) attempts?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() solved?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) timeTakenMinutes?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() timeComplexity?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() spaceComplexity?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() solution?: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() lastRevisedAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() nextRevisionAt?: string;
}
