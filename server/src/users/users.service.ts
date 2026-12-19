import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { settings: true },
    });
    if (!user) throw new NotFoundException('User not found');
    const { passwordHash: _passwordHash, ...rest } = user;
    return rest;
  }

  async updateMe(userId: string, data: Prisma.UserUpdateInput) {
    const user = await this.prisma.user.update({ where: { id: userId }, data });
    const { passwordHash: _passwordHash, ...rest } = user;
    return rest;
  }

  async updateSettings(userId: string, data: Prisma.SettingsUpdateInput) {
    return this.prisma.settings.update({ where: { userId }, data });
  }
}
