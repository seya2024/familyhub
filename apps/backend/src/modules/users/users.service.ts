/**
 * FamilyHub - apps/backend/src/modules/users/users.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { assertHumanDob, normalizeEthiopianPhone, phoneLookupCandidates } from '../auth/utils/auth.validators';

@Injectable()
/** export class definition. */
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  getMe(userId: string) {
    return this.prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
  }

  async updateMe(userId: string, data: { displayName?: string; bio?: string; locale?: string; timezone?: string; phone?: string; dateOfBirth?: string; address?: string; gender?: string }) {
    let phone: string | undefined;
    if (data.phone !== undefined) {
      const normalized = normalizeEthiopianPhone(String(data.phone || ''));
      if (!normalized) throw new BadRequestException('Phone must be a valid number (09..., 07..., or +251...)');
      const candidates = phoneLookupCandidates(normalized);
      const existing = await this.prisma.user.findFirst({ where: { id: { not: userId }, phone: { in: candidates } }, select: { id: true } });
      if (existing) throw new ConflictException('An account with this phone number already exists');
      phone = normalized;
    }

    let dateOfBirth: Date | undefined;
    if (data.dateOfBirth !== undefined && String(data.dateOfBirth).trim()) {
      dateOfBirth = assertHumanDob(String(data.dateOfBirth), 1, 100);
    }

    if (phone !== undefined) {
      await this.prisma.user.update({ where: { id: userId }, data: { phone } });
    }

    return this.prisma.userProfile.upsert({
      where: { userId },
      create: { userId, displayName: data.displayName ?? 'User', bio: data.bio, locale: data.locale ?? 'en', timezone: data.timezone ?? 'UTC', dateOfBirth, ...(data.address !== undefined ? { address: data.address } : {}) },
      update: { displayName: data.displayName, bio: data.bio, locale: data.locale, timezone: data.timezone, dateOfBirth, ...(data.address !== undefined ? { address: data.address } : {}) },});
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
