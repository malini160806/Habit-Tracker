import { PartialType } from '@nestjs/swagger';
import { CreateSleepLogDto } from './create-sleep-log.dto.js';

export class UpdateSleepLogDto extends PartialType(CreateSleepLogDto) {}
