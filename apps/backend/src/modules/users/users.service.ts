/**
 * FamilyHub - apps/backend/src/modules/users/users.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
/** export class definition. */
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  getMe(userId: string) {
    return this.prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
  }

  updateMe(userId: string, data: { displayName?: string; bio?: string; locale?: string; timezone?: string }) {
    return this.prisma.userProfile.upsert({
      where: { userId },
      create: { userId, displayName: data.displayName ?? 'User', bio: data.bio, locale: data.locale ?? 'en', timezone: data.timezone ?? 'UTC' },
      update: { displayName: data.displayName, bio: data.bio, locale: data.locale, timezone: data.timezone },
    });
  }

  /** Records user activity for online/offline presence. */
  async heartbeat(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { lastActiveAt: new Date() } });
    return { ok: true, lastActiveAt: new Date().toISOString() };
  }

  /** Uploads and sets the current user's profile avatar (local dev storage). */
  async uploadAvatar(userId: string, dto: { originalName: string; mimeType: string; dataBase64: string }) {
    const id = randomUUID();
    const safeName = (dto.originalName || 'avatar').replace(/[^a-zA-Z0-9._-]/g, '_');
    const relDir = join('avatars', userId);
    const absDir = join(process.cwd(), 'uploads', relDir);
    if (!existsSync(absDir)) mkdirSync(absDir, { recursive: true });
    const fileName = `${id}-${safeName}`;
    const absPath = join(absDir, fileName);
    const base64 = (dto.dataBase64 || '').replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(base64, 'base64');
    writeFileSync(absPath, buf);
    const url = `/uploads/${relDir.replace(/\\/g, '/')}/${fileName}`;
    const profile = await this.prisma.userProfile.upsert({
      where: { userId },
      create: { userId, displayName: 'User', avatarUrl: url },
      update: { avatarUrl: url },
      include: { user: false },
    });
    return { ...profile, avatarUrl: url };
  }
}
