import { PartialType } from '@nestjs/swagger';
import { CreateFocusSessionDto } from './create-focus-session.dto.js';

export class UpdateFocusSessionDto extends PartialType(CreateFocusSessionDto) {}
