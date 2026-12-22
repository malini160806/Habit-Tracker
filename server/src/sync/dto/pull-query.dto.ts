import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class BootstrapBodyDto {
  @ApiProperty()
  @IsString()
  deviceId!: string;
}

export class PullQueryDto {
  @ApiPropertyOptional({ description: 'Opaque cursor — the last seq this device has already applied. Omit for 0.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cursor?: number;

  @ApiPropertyOptional({ default: 200, maximum: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;
}

export class BootstrapQueryDto {
  @ApiPropertyOptional({
    description:
      'Echo back the cursor from a previous page of the SAME bootstrap session to keep a consistent snapshot boundary across resumed/paginated calls. Omit on the very first call.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cursor?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skip?: number;

  @ApiPropertyOptional({ default: 200, maximum: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  take?: number;

  @ApiPropertyOptional({ description: 'Which entity type page to fetch next, for resumable bootstrap' })
  @IsOptional()
  @IsString()
  entityType?: string;
}
