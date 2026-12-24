import { PartialType } from '@nestjs/swagger';
import { CreateVisionBoardDto } from './create-vision-board.dto.js';

export class UpdateVisionBoardDto extends PartialType(CreateVisionBoardDto) {}
