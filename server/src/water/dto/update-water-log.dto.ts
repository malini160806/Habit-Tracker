import { PartialType } from '@nestjs/swagger';
import { CreateWaterLogDto } from './create-water-log.dto.js';

export class UpdateWaterLogDto extends PartialType(CreateWaterLogDto) {}
