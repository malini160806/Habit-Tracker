import { PartialType } from '@nestjs/swagger';
import { CreateFreelanceClientDto } from './create-freelance-client.dto.js';

export class UpdateFreelanceClientDto extends PartialType(CreateFreelanceClientDto) {}
