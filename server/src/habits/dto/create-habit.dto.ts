import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min,
} from 'class-validator';

const TARGET_TYPES = ['boolean', 'numeric', 'time'];
const FREQUENCIES = ['daily', 'weekly', 'weekdays', 'custom'];
const POLARITIES = ['positive', 'negative'];

export class CreateHabitDto {
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty() @IsString() category!: string;
  @ApiProperty() @IsString() icon!: string;
  @ApiProperty() @IsString() color!: string;
  @ApiProperty() @IsString() plantType!: string;
  @ApiProperty({ enum: FREQUENCIES }) @IsIn(FREQUENCIES) frequency!: string;

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  weekdays?: number[];

  @ApiProperty({ enum: TARGET_TYPES }) @IsIn(TARGET_TYPES) targetType!: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() targetValue?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() targetUnit?: string;
  @ApiProperty({ enum: POLARITIES }) @IsIn(POLARITIES) polarity!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() reminderTime?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() archived?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() sortOrder?: number;
}
