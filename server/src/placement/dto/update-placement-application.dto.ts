import { PartialType } from '@nestjs/swagger';
import { CreatePlacementApplicationDto } from './create-placement-application.dto.js';

export class UpdatePlacementApplicationDto extends PartialType(CreatePlacementApplicationDto) {}
