import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateVocabWordDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() word!: string;
  @ApiProperty() @IsString() meaning!: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) synonyms?: string[];
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) antonyms?: string[];
  @ApiProperty() @IsString() example!: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() lastReviewedAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() nextReviewAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(5) masteryLevel?: number;
}
