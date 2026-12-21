import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsISO8601, IsInt, IsNumber, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';
import { CreateHabitDto } from './create-habit.dto.js';

export class BulkImportHabitsDto {
  @ApiProperty({ type: [CreateHabitDto] })
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => CreateHabitDto)
  habits!: CreateHabitDto[];
}

export class ImportCompletionDto {
  @ApiProperty() @IsUUID() habitId!: string;
  @ApiProperty() @IsString() date!: string; // yyyy-MM-dd
  @ApiProperty() @IsNumber() value!: number;
  @ApiProperty() @IsISO8601() completedAt!: string;
  @ApiProperty() @IsInt() @Min(0) xpAwarded!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() reason?: string;
}

export class BulkImportCompletionsDto {
  @ApiProperty({ type: [ImportCompletionDto] })
  @IsArray()
  @ArrayMaxSize(5000)
  @ValidateNested({ each: true })
  @Type(() => ImportCompletionDto)
  completions!: ImportCompletionDto[];
}
