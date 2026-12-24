import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, IsObject, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateJournalEntryDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() date!: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(5) mood?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(10) energy?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(10) stress?: number;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) gratitude?: string[];
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) goodThings?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() reflection?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() oneLineMemory?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() freeWriting?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @ApiPropertyOptional({ type: Object }) @IsOptional() @IsObject() prompts?: Record<string, string>;
}
