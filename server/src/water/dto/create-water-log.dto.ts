import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsISO8601, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateWaterLogDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() date!: string;
  @ApiProperty() @IsInt() @Min(1) amountMl!: number;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() loggedAt?: string;
}
