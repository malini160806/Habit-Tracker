import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

const STAGES = ['applied', 'online-assessment', 'technical-interview', 'hr-interview', 'offer', 'rejected'];

export class CreatePlacementApplicationDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsString() company!: string;
  @ApiProperty() @IsString() role!: string;
  @ApiProperty() @IsString() appliedAt!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() salaryPackage?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() jobDescription?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() jobUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() referral?: boolean;
  @ApiPropertyOptional({ enum: STAGES }) @IsOptional() @IsIn(STAGES) stage?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() followUpDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}
