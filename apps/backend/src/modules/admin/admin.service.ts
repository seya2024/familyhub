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
  async dashboard(user: { isPlatformAdmin?: boolean }) {
    this.assertAdmin(user);
    const since7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const since10m = new Date(Date.now() - 10 * 60 * 1000);
    const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [users, families, posts, media, profiles, recentPosts, recentComments, recentReactions, onlineFamilies, recentActivities, posts30, profilesAddr] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.family.count(),
      this.prisma.post.count(),
      this.prisma.mediaAsset.count(),
      (this.prisma as any).userProfile.findMany({ select: { dateOfBirth: true } }).catch(() => []),
      this.prisma.post.findMany({ where: { createdAt: { gte: since7 } }, select: { createdAt: true } }),
      (this.prisma as any).comment.findMany({ where: { createdAt: { gte: since7 } }, select: { createdAt: true } }),
      (this.prisma as any).reaction.findMany({ where: { createdAt: { gte: since7 } }, select: { createdAt: true } }),
      this.prisma.family.findMany({
        where: { status: 'active' as any },
        select: { id: true, name: true, status: true, updatedAt: true, memberships: { select: { user: { select: { lastActiveAt: true } } } } },
        take: 50,
        orderBy: { updatedAt: 'desc' },
      }).catch(() => []),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 12, include: { actor: { select: { email: true, profile: { select: { displayName: true } } } }, family: { select: { name: true } } } }).catch(() => []),
      this.prisma.post.findMany({ where: { createdAt: { gte: since30 } }, select: { createdAt: true } }).catch(() => []),
      (this.prisma as any).userProfile.findMany({ select: { address: true } }).catch(() => []),
    ]);

    // Age segmentation buckets.
    const buckets: any = { '0-12':0,'13-17':0,'18-24':0,'25-34':0,'35-44':0,'45-54':0,'55+':0,'Unknown':0 };
    const now = new Date();
    for (const p of profiles as any[]) {
      const dob = p?.dateOfBirth ? new Date(p.dateOfBirth) : null;
      if (!dob || isNaN(dob.getTime())) { buckets['Unknown']++; continue; }
      let age = now.getFullYear() - dob.getFullYear();
      const m = now.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
      if (age <= 12) buckets['0-12']++; else if (age <= 17) buckets['13-17']++; else if (age <= 24) buckets['18-24']++;
      else if (age <= 34) buckets['25-34']++; else if (age <= 44) buckets['35-44']++; else if (age <= 54) buckets['45-54']++; else buckets['55+']++;
    }
    const ageSegmentation = Object.keys(buckets).map((label) => ({ label, value: buckets[label] }));

    // Post engagement (last 7 days).
    const days: any[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - i);
      const next = new Date(d); next.setDate(d.getDate() + 1);
      const key = d.toLocaleDateString(undefined, { weekday: 'short' });
      const inDay = (arr:any[]) => arr.filter((x:any) => { const t=new Date(x.createdAt); return t>=d && t<next; }).length;
      days.push({ label: key, posts: inDay(recentPosts as any[]), comments: inDay(recentComments as any[]), reactions: inDay(recentReactions as any[]) });
    }

    const onlineFamilyList = (onlineFamilies as any[]).map((f:any) => {
      const onlineCount = (f.memberships || []).filter((m:any) => m.user?.lastActiveAt && new Date(m.user.lastActiveAt) >= since10m).length;
      return { id:f.id, name:f.name, status:f.status, onlineCount, members: (f.memberships||[]).length };
    }).sort((a:any,b:any)=>b.onlineCount-a.onlineCount || b.members-a.members).slice(0,8);

    // Activity heatmap (last 7 days x 4 day-parts)
    const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const heatmap = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - i);
      const next = new Date(d); next.setDate(d.getDate()+1);
      const buckets = [0,0,0,0]; // Night/Morning/Afternoon/Evening
      const add = (arr:any[]) => arr.forEach((x:any)=>{ const t=new Date(x.createdAt); if(t>=d && t<next){ const h=t.getHours(); const idx=h<6?0:h<12?1:h<18?2:3; buckets[idx]++; } });
      add(recentPosts as any[]); add(recentComments as any[]); add(recentReactions as any[]);
      heatmap.push({ day: dayNames[d.getDay()], values: buckets });
    }

    // Growth trend (last 30 days grouped into 6 points)
    const growth:any[] = [];
    for(let i=5;i>=0;i--){
      const start=new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate()-(i+1)*5);
      const end=new Date(); end.setHours(0,0,0,0); end.setDate(end.getDate()-i*5);
      const count=(posts30 as any[]).filter((p:any)=>{const t=new Date(p.createdAt); return t>=start && t<end;}).length;
      growth.push({ label: end.toLocaleDateString(undefined,{month:'short',day:'numeric'}), posts: count });
    }

    // Geographic/regional distribution (from profile address text, best-effort)
    const geoMap:any = {};
    for(const p of (profilesAddr as any[])){
      const raw = String(p?.address||'').trim(); if(!raw) continue;
      const part = raw.split(',').map((x:string)=>x.trim()).filter(Boolean).pop() || raw;
      const key = part.length>24 ? part.slice(0,24) : part;
      geoMap[key] = (geoMap[key]||0)+1;
    }
    const geoDistribution = Object.keys(geoMap).map(k=>({label:k, value:geoMap[k]})).sort((a,b)=>b.value-a.value).slice(0,6);

    return { users, families, posts, media, ageSegmentation, engagement: days, onlineFamilies: onlineFamilyList, recentActivities: recentActivities, heatmap, growth, geoDistribution };
  }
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
