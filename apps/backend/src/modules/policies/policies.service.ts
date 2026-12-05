import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import * as fs from 'fs';
import * as path from 'path';

export type PolicyMeta = { key: string; title: string; version: string; effectiveDate: string; file: string; summary: string; required: boolean; category: string };

const POLICIES: PolicyMeta[] = [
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

  list() { return POLICIES; }

  /** Reads a policy markdown document by key. */
  get(key: string) {
    const meta = POLICIES.find(p => p.key === key);
    if (!meta) throw new NotFoundException('Policy not found');
    const candidates = [
      path.resolve(process.cwd(), 'docs/policies', meta.file),
      path.resolve(process.cwd(), '../../docs/policies', meta.file),
      path.resolve(__dirname, '../../../../../../docs/policies', meta.file),
      path.resolve(__dirname, '../../../../../docs/policies', meta.file),
    ];
    let content = '';
    for (const p of candidates) { if (fs.existsSync(p)) { content = fs.readFileSync(p, 'utf8'); break; } }
    if (!content) content = '# ' + meta.title + '\n\nPolicy document is not available on this server.';
    return { ...meta, content };
  }

  /** Records a user's acceptance of a policy version (audit-friendly). */
  async accept(userId: string, key: string) {
    const meta = POLICIES.find(p => p.key === key);
    if (!meta) throw new NotFoundException('Policy not found');
    return (this.prisma as any).policyAcceptance.upsert({
      where: { userId_policyKey_policyVersion: { userId, policyKey: meta.key, policyVersion: meta.version } },
      update: { acceptedAt: new Date() },
      create: { userId, policyKey: meta.key, policyVersion: meta.version },
    });
  }

  /** Lists versions for a policy (file-backed manifest currently keeps current + historical metadata). */
  versions(key: string) {
    const meta = POLICIES.find(p => p.key === key);
    if (!meta) throw new NotFoundException('Policy not found');
    return [{ version: meta.version, effectiveDate: meta.effectiveDate, status: 'published', requiresReacceptance: true }];
  }

  /** Returns required/outstanding policy status for a user (used for enforcement). */
  async status(userId: string) {
    const acceptances = await (this.prisma as any).policyAcceptance.findMany({ where: { userId } });
    const required = POLICIES.filter(p => p.required);
    const outstanding = required.filter(p => !acceptances.some((a:any) => a.policyKey === p.key && a.policyVersion === p.version));
    return { required: required.map(p => ({ key:p.key, title:p.title, version:p.version })), accepted: acceptances, outstanding: outstanding.map(p => ({ key:p.key, title:p.title, version:p.version })), complete: outstanding.length === 0 };
  }

  /** Lists the current user's policy acceptances. */
  async myAcceptances(userId: string) {
    return (this.prisma as any).policyAcceptance.findMany({ where: { userId }, orderBy: { acceptedAt: 'desc' } });
  }

  /** Admin report: acceptance counts per policy version. */
  async acceptanceReport() {
    const rows = await (this.prisma as any).policyAcceptance.groupBy({ by: ['policyKey', 'policyVersion'], _count: { _all: true } });
    return POLICIES.map(p => ({ key:p.key, title:p.title, version:p.version, required:p.required, acceptances: (rows.find((r:any)=>r.policyKey===p.key && r.policyVersion===p.version)?._count?._all) || 0 }));
  }
}
