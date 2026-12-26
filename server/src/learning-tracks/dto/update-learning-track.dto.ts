import { PartialType } from '@nestjs/swagger';
import { CreateLearningTrackDto } from './create-learning-track.dto.js';

export class UpdateLearningTrackDto extends PartialType(CreateLearningTrackDto) {}
