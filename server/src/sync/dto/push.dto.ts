import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsObject, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';

export const SYNC_ENTITY_TYPES = [
  'habit',
  'habitCompletion',
  'task',
  'goal',
  'project',
  'journalEntry',
  'note',
  'calendarNote',
  'book',
  'vocabWord',
  'waterLog',
  'sleepLog',
  'exerciseLog',
  'wellnessLog',
  'focusSession',
  'dsaProblem',
  'placementApplication',
  'freelanceClient',
  'freelanceProject',
  'financeTransaction',
  'achievement',
  'visionBoard',
  'visionCard',
  'learningTrack',
] as const;
export const SYNC_OPERATIONS = ['CREATE', 'UPDATE', 'DELETE', 'UPSERT'] as const;

export class PushMutationDto {
  @ApiProperty({ description: 'Client-generated UUID — the idempotency key for this mutation' })
  @IsUUID()
  mutationId!: string;

  @ApiProperty({ enum: SYNC_ENTITY_TYPES })
  @IsIn(SYNC_ENTITY_TYPES)
  entityType!: (typeof SYNC_ENTITY_TYPES)[number];

  @ApiProperty({ description: 'Client-generated UUID for the entity (same id used locally in Dexie)' })
  @IsUUID()
  entityId!: string;

  @ApiProperty({ enum: SYNC_OPERATIONS })
  @IsIn(SYNC_OPERATIONS)
  operation!: (typeof SYNC_OPERATIONS)[number];

  @ApiPropertyOptional({ description: 'Required for UPDATE/DELETE — the version this edit was based on' })
  @IsOptional()
  @IsInt()
  @Min(0)
  baseVersion?: number;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  payload?: Record<string, unknown>;
}

export class PushRequestDto {
  @ApiProperty()
  @IsString()
  deviceId!: string;

  @ApiProperty({ type: [PushMutationDto] })
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => PushMutationDto)
  mutations!: PushMutationDto[];
}
