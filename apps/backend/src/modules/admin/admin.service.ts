/**
 * FamilyHub - apps/backend/src/modules/admin/admin.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
/** export class definition. */
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}
  private assertAdmin(user: { isPlatformAdmin?: boolean }) { if (!user?.isPlatformAdmin) throw new ForbiddenException('Platform admin required'); }
  /** Handles this operation. */
  async dashboard(user: { isPlatformAdmin?: boolean }) { this.assertAdmin(user); const [users, families, posts, media] = await Promise.all([this.prisma.user.count(), this.prisma.family.count(), this.prisma.post.count(), this.prisma.mediaAsset.count()]); return { users, families, posts, media }; }
  /** Handles this operation. */
  async users(user: { isPlatformAdmin?: boolean }) { this.assertAdmin(user); return this.prisma.user.findMany({ include: { profile: true }, orderBy: { createdAt: 'desc' }, take: 100 }); }
  /** Handles this operation. */
  async families(user: { isPlatformAdmin?: boolean }) { this.assertAdmin(user); return this.prisma.family.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }); }
  /** Handles this operation. */
  async audit(user: { isPlatformAdmin?: boolean }) { this.assertAdmin(user); return this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }); }
}
