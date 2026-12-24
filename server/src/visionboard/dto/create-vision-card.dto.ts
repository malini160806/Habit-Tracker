import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';

const TYPES = ['image', 'quote', 'text'];

export class CreateVisionCardDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() id?: string;
  @ApiProperty() @IsUUID() boardId!: string;
  @ApiProperty({ enum: TYPES }) @IsIn(TYPES) type!: string;
  // For an image card this is intentionally absent/empty from the server's point of
  // view — see SYNC_COVERAGE.md "Attachments": the real base64 data URL never leaves
  // the originating device. Quote/text cards send their real content here.
  @ApiPropertyOptional() @IsOptional() @IsString() content?: string;
  @ApiProperty() @IsNumber() x!: number;
  @ApiProperty() @IsNumber() y!: number;
  @ApiProperty() @IsNumber() width!: number;
  @ApiProperty() @IsNumber() height!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() rotation?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() color?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() linkedGoalId?: string;
}
