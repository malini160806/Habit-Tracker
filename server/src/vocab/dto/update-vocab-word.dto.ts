import { PartialType } from '@nestjs/swagger';
import { CreateVocabWordDto } from './create-vocab-word.dto.js';

export class UpdateVocabWordDto extends PartialType(CreateVocabWordDto) {}
