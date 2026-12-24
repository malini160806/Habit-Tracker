import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Min } from 'class-validator';

const STATUSES = ['want-to-read', 'reading', 'completed', 'paused'];

export class CreateBookDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() author!: string;
  @ApiProperty() @IsString() coverColor!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() coverUrl?: string;
  @ApiProperty() @IsInt() @Min(1) totalPages!: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) pagesRead?: number;
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) rating?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) favoriteQuotes?: string[];
  @ApiPropertyOptional() @IsOptional() @IsISO8601() startedAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() completedAt?: string;
}
