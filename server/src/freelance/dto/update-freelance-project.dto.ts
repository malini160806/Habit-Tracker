import { PartialType } from '@nestjs/swagger';
import { CreateFreelanceProjectDto } from './create-freelance-project.dto.js';

export class UpdateFreelanceProjectDto extends PartialType(CreateFreelanceProjectDto) {}
