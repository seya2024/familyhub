import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import * as fs from 'fs';
import * as path from 'path';

type SeedPolicy = { key: string; title: string; version: string; effectiveDate: string; file: string; summary: string; required: boolean; category: string };

const SEED: SeedPolicy[] = [
  { key:'privacy-policy', title:'Privacy Policy', version:'1.0', effectiveDate:'2026-12-05', file:'privacy-policy.md', summary:'How FamilyHub collects, uses, stores, and protects personal information.', required:true, category:'privacy' },
  { key:'terms-of-service', title:'Terms of Service', version:'1.0', effectiveDate:'2026-12-05', file:'terms-of-service.md', summary:'Rules for using FamilyHub, accounts, subscriptions, and responsibilities.', required:true, category:'terms' },
  { key:'community-guidelines', title:'Community Guidelines', version:'1.0', effectiveDate:'2026-12-05', file:'community-guidelines.md', summary:'Standards for respectful, safe communication and moderation.', required:true, category:'community' },
  { key:'family-space-membership-policy', title:'Family Space & Membership Policy', version:'1.0', effectiveDate:'2026-12-05', file:'family-space-membership-policy.md', summary:'How family spaces, invitations, roles, ownership, and membership are governed.', required:true, category:'governance' },
  { key:'content-sharing-policy', title:'Content Sharing Policy', version:'1.0', effectiveDate:'2026-12-05', file:'content-sharing-policy.md', summary:'Rules for sharing photos, videos, memories, and other family content.', required:true, category:'content' },
  { key:'data-security-retention-policy', title:'Data Security & Retention Policy', version:'1.0', effectiveDate:'2026-12-05', file:'data-security-retention-policy.md', summary:'Security controls, retention schedules, backups, and incident response.', required:true, category:'security' },
  { key:'child-protection-policy', title:'Child Protection Policy', version:'1.0', effectiveDate:'2026-12-05', file:'child-protection-policy.md', summary:'Safeguards for minors, guardian consent, and child data protection.', required:true, category:'child-safety' },
];

@Injectable()
export class PoliciesService {
  constructor(private readonly prisma: PrismaService) {}

  // Admin policy actions are restricted to platform admins.
  private async assertPlatformAdmin(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, isPlatformAdmin: true } });
    if (!user?.isPlatformAdmin) throw new ForbiddenException('Platform admin required');
  }

  private readDoc(file: string, title: string) {
    const candidates = [
      path.resolve(process.cwd(), 'docs/policies', file),
      path.resolve(process.cwd(), '../../docs/policies', file),
      path.resolve(__dirname, '../../../../../../docs/policies', file),
      path.resolve(__dirname, '../../../../../docs/policies', file),
    ];
    for (const p of candidates) { if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8'); }
    return '# ' + title + '\n\nPolicy document is not available on this server.';
  }

  /** Ensures the 7 baseline policies exist as published v1.0 (idempotent). */
  async ensureSeeded() {
    for (const p of SEED) {
      const policy = await (this.prisma as any).policy.upsert({
        where: { code: p.key },
        update: { title: p.title, description: p.summary, category: p.category, isActive: true },
        create: { code: p.key, title: p.title, description: p.summary, category: p.category, isActive: true },
      });
      const existing = await (this.prisma as any).policyVersion.findFirst({ where: { policyId: policy.id, version: p.version } });
      if (!existing) {
        await (this.prisma as any).policyVersion.create({
          data: { policyId: policy.id, version: p.version, content: this.readDoc(p.file, p.title), effectiveAt: new Date(p.effectiveDate), publishedAt: new Date(), requiresReacceptance: true, status: 'published' },
        });
      }
    }
  }

  async list() {
    await this.ensureSeeded();
    const policies = await (this.prisma as any).policy.findMany({ where: { isActive: true }, include: { versions: { orderBy: { createdAt: 'desc' } } }, orderBy: { createdAt: 'asc' } });
    return policies.map((p:any) => {
      const current = p.versions.find((v:any)=>v.status==='published') || p.versions[0];
      return { key: p.code, id: p.id, title: p.title, description: p.description, category: p.category, version: current?.version || '1.0', effectiveDate: current?.effectiveAt || current?.publishedAt || p.createdAt, required: true, summary: p.description };
    });
  }

  async get(code: string) {
    await this.ensureSeeded();
    const p = await (this.prisma as any).policy.findUnique({ where: { code }, include: { versions: { orderBy: { createdAt: 'desc' } } } });
    if (!p) throw new NotFoundException('Policy not found');
    const current = p.versions.find((v:any)=>v.status==='published') || p.versions[0];
    if (!current) throw new NotFoundException('Policy version not found');
    return { key: p.code, id: p.id, title: p.title, description: p.description, category: p.category, version: current.version, effectiveDate: current.effectiveAt || current.publishedAt, required: true, summary: p.description, content: current.content, policyVersionId: current.id, status: current.status };
  }

  async versions(code: string) {
    await this.ensureSeeded();
    const p = await (this.prisma as any).policy.findUnique({ where: { code }, include: { versions: { orderBy: { createdAt: 'desc' } } } });
    if (!p) throw new NotFoundException('Policy not found');
    return p.versions.map((v:any) => ({ id:v.id, version:v.version, effectiveDate:v.effectiveAt, publishedAt:v.publishedAt, status:v.status, requiresReacceptance:v.requiresReacceptance }));
  }

  async accept(userId: string, code: string) {
    const detail = await this.get(code);
    const existing = await (this.prisma as any).policyAcceptance.findFirst({ where: { userId, policyVersionId: detail.policyVersionId } });
    if (existing) return existing;
    return (this.prisma as any).policyAcceptance.create({ data: { userId, policyVersionId: detail.policyVersionId, acceptanceMethod: 'web_click' } });
  }

  async myAcceptances(userId: string) {
    await this.ensureSeeded();
    const rows = await (this.prisma as any).policyAcceptance.findMany({ where: { userId }, include: { policyVersion: { include: { policy: true } } }, orderBy: { acceptedAt: 'desc' } });
    return rows.map((r:any) => ({ id:r.id, policyKey:r.policyVersion.policy.code, policyVersion:r.policyVersion.version, acceptedAt:r.acceptedAt, acceptanceMethod:r.acceptanceMethod }));
  }

  async status(userId: string) {
    const policies = await this.list();
    const acceptances = await this.myAcceptances(userId);
    const outstanding = policies.filter((p:any) => !acceptances.some((a:any)=>a.policyKey===p.key && a.policyVersion===p.version));
    return { required: policies.map((p:any)=>({key:p.key,title:p.title,version:p.version})), accepted: acceptances, outstanding: outstanding.map((p:any)=>({key:p.key,title:p.title,version:p.version})), complete: outstanding.length===0 };
  }

  async acceptanceReport(actorUserId: string) {
    await this.assertPlatformAdmin(actorUserId);
    await this.ensureSeeded();
    const policies = await (this.prisma as any).policy.findMany({ include: { versions: { orderBy: { createdAt: 'desc' } } }, orderBy: { createdAt: 'asc' } });
    const rows = await (this.prisma as any).policyAcceptance.groupBy({ by: ['policyVersionId'], _count: { _all: true } });
    return policies.map((p:any) => {
      const current = p.versions.find((v:any)=>v.status==='published') || p.versions[0];
      const count = current ? (rows.find((r:any)=>r.policyVersionId===current.id)?._count?._all || 0) : 0;
      return { key:p.code, title:p.title, version:current?.version||'1.0', required:true, acceptances: count };
    });
  }

  // Phase 1 admin operations (minimal)
  async createPolicy(actorUserId: string, dto:any) {
    await this.assertPlatformAdmin(actorUserId);
    return (this.prisma as any).policy.create({ data: { code:dto.code, title:dto.title, description:dto.description||null, category:dto.category||'general', isActive: dto.isActive ?? true } });
  }
  async updatePolicy(actorUserId: string, id:string, dto:any) {
    await this.assertPlatformAdmin(actorUserId);
    return (this.prisma as any).policy.update({ where:{id}, data:{ title:dto.title ?? undefined, description:dto.description ?? undefined, category:dto.category ?? undefined, isActive:dto.isActive ?? undefined } });
  }
  async createVersion(actorUserId: string, policyId:string, dto:any) {
    await this.assertPlatformAdmin(actorUserId);
    const userId = actorUserId;
    const p = await (this.prisma as any).policy.findUnique({ where:{id:policyId} });
    if(!p) throw new NotFoundException('Policy not found');
    return (this.prisma as any).policyVersion.create({ data:{ policyId, version:dto.version, content:dto.content, effectiveAt:dto.effectiveAt?new Date(dto.effectiveAt):null, requiresReacceptance:dto.requiresReacceptance ?? true, status:'draft', createdBy:userId } });
  }
  async publishVersion(actorUserId: string, policyId:string, versionId:string) {
    await this.assertPlatformAdmin(actorUserId);
    const v = await (this.prisma as any).policyVersion.findUnique({ where:{id:versionId} });
    if(!v || v.policyId !== policyId) throw new NotFoundException('Policy version not found');
    if(v.status === 'published') return v;
    // archive other published versions for this policy (immutable history kept)
    await (this.prisma as any).policyVersion.updateMany({ where:{ policyId, status:'published' }, data:{ status:'archived' } });
    return (this.prisma as any).policyVersion.update({ where:{id:versionId}, data:{ status:'published', publishedAt:new Date(), effectiveAt: v.effectiveAt || new Date() } });
  }
  async adminList(actorUserId: string) {
    await this.assertPlatformAdmin(actorUserId);
    await this.ensureSeeded();
    return (this.prisma as any).policy.findMany({ include:{ versions:{ orderBy:{ createdAt:'desc' } } }, orderBy:{ createdAt:'asc' } }); }
  async adminGet(actorUserId: string, id:string) {
    await this.assertPlatformAdmin(actorUserId);
    return (this.prisma as any).policy.findUnique({ where:{id}, include:{ versions:{ orderBy:{ createdAt:'desc' } } } });
  }
}
