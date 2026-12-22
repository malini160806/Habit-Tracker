import { ValidationPipe } from '@nestjs/common';
import type { Type } from '@nestjs/common';

/**
 * Validates+whitelists a raw mutation payload against an existing DTO class, reusing the
 * exact same ValidationPipe behavior the regular REST controllers get (whitelist strips
 * any field not declared on the DTO — e.g. a client-sent `userId` or `xpAwarded` on a
 * habit-completion payload is silently dropped, never trusted). Throws BadRequestException
 * on invalid input, identical to a normal controller's pipe.
 */
const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: false });

export async function validateWithDto<T extends object>(payload: unknown, dto: Type<T>): Promise<T> {
  return pipe.transform(payload ?? {}, { type: 'body', metatype: dto }) as Promise<T>;
}
