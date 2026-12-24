import { PartialType } from '@nestjs/swagger';
import { CreateVisionCardDto } from './create-vision-card.dto.js';

export class UpdateVisionCardDto extends PartialType(CreateVisionCardDto) {}
