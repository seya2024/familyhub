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

  /** Suspends or activates a user account. */
  async setUserStatus(actor: { isPlatformAdmin?: boolean }, userId: string, status: 'active' | 'suspended') {
    this.assertAdmin(actor);
    const safe = status === 'suspended' ? 'suspended' : 'active';
    return this.prisma.user.update({ where: { id: userId }, data: { status: safe }, include: { profile: true } });
  }

  /** Returns users grouped by family space for platform admin. */
  async userAccounts(user: { isPlatformAdmin?: boolean }) {
    this.assertAdmin(user);
    const families = await this.prisma.family.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        memberships: {
          include: { user: { include: { profile: true } } },
          orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
        },
      },
    });
    return families.map((f: any) => ({
      id: f.id,
      name: f.name,
      description: f.description,
      status: f.status,
      createdAt: f.createdAt,
      admins: f.memberships.filter((m: any) => m.role === 'owner' || m.role === 'admin').map((m: any) => m.user?.profile?.displayName || m.user?.email),
      members: f.memberships.map((m: any) => ({
        id: m.id,
        userId: m.user?.id,
        role: m.role,
        status: m.status,
        accountStatus: m.user?.status || 'active',
        joinedAt: m.joinedAt,
        name: m.user?.profile?.displayName || 'Unnamed user',
        email: m.user?.email,
      })),
    }));
  }
}
