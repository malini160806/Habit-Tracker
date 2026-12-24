import { PartialType } from '@nestjs/swagger';
import { CreateDsaProblemDto } from './create-dsa-problem.dto.js';

export class UpdateDsaProblemDto extends PartialType(CreateDsaProblemDto) {}
