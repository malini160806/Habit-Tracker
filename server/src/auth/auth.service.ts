import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { LoginDto } from './dto/login.dto.js';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

const DEFAULT_WIDGET_ORDER = [
  'priorities', 'habits', 'garden', 'water', 'focus', 'mood', 'journal', 'goals', 'streaks', 'stats',
];

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('An account with this email already exists');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        name: dto.name,
        settings: {
          create: {
            dashboardWidgetOrder: DEFAULT_WIDGET_ORDER,
          },
        },
      },
    });

    const tokens = await this.issueTokenPair(user.id, user.email);
    return { user: this.sanitize(user), ...tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Invalid email or password');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid email or password');

    const tokens = await this.issueTokenPair(user.id, user.email);
    return { user: this.sanitize(user), ...tokens };
  }

  async refresh(userId: string, jti: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const candidates = await this.prisma.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    });

    let matched: (typeof candidates)[number] | undefined;
    for (const candidate of candidates) {
      if (await bcrypt.compare(jti, candidate.tokenHash)) {
        matched = candidate;
        break;
      }
    }
    if (!matched) throw new UnauthorizedException('Refresh token is no longer valid');

    await this.prisma.refreshToken.update({
      where: { id: matched.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.issueTokenPair(user.id, user.email);
    return { user: this.sanitize(user), ...tokens };
  }

  async logout(userId: string, jti: string | null) {
    if (!jti) {
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return;
    }
    const candidates = await this.prisma.refreshToken.findMany({ where: { userId, revokedAt: null } });
    for (const candidate of candidates) {
      if (await bcrypt.compare(jti, candidate.tokenHash)) {
        await this.prisma.refreshToken.update({ where: { id: candidate.id }, data: { revokedAt: new Date() } });
        break;
      }
    }
  }

  private async issueTokenPair(userId: string, email: string): Promise<TokenPair> {
    const accessExpiresIn = this.config.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '15m';
    const accessToken = await this.jwt.signAsync(
      { sub: userId, email },
      {
        secret: this.config.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: accessExpiresIn as never,
      },
    );

    const jti = randomUUID();
    const refreshExpiresIn = this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '30d';
    const refreshToken = await this.jwt.signAsync(
      { sub: userId, jti },
      { secret: this.config.get<string>('JWT_REFRESH_SECRET'), expiresIn: refreshExpiresIn as never },
    );

    const refreshExpiresAt = new Date(Date.now() + parseDurationMs(refreshExpiresIn));
    const tokenHash = await bcrypt.hash(jti, 10);
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash, expiresAt: refreshExpiresAt },
    });

    return { accessToken, refreshToken, refreshExpiresAt };
  }

  private sanitize(user: { passwordHash: string; [key: string]: unknown }) {
    const { passwordHash: _passwordHash, ...rest } = user;
    return rest;
  }
}

function parseDurationMs(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value.trim());
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = match[2];
  const unitMs = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[unit] ?? 86_400_000;
  return amount * unitMs;
}
