import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatarColor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  onboardingComplete?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  wakeTime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sleepTime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  waterTargetMl?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  bookTargetPerYear?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skillsToLearn?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  careerGoalsText?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  financeGoalsText?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  topGoals?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  habitsToBuild?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  habitsToQuit?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  yearVision?: string;
}
