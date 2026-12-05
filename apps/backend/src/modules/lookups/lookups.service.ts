/**
 * FamilyHub - lookups service.
 * Purpose: provides configurable lookup/reference data for the platform.
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

/** Default relationship lookup values (used as seed/fallback). */
const DEFAULT_PLANS = [
  { code:'free', name:'Free', description:'Basic family space', priceCents:0, currency:'USD', interval:'month', isActive:true, limitsJson:{ members:10, storageGb:1 } },
  { code:'family_plus', name:'Family Plus', description:'More storage and members', priceCents:999, currency:'USD', interval:'month', isActive:true, limitsJson:{ members:50, storageGb:50 } },
];

const DEFAULT_RELATIONSHIPS: string[] = [
  'Father','Mother','Husband','Wife','Son','Daughter','Brother','Sister',
  'Grandfather','Grandmother','Grandson','Granddaughter',
  'Uncle','Aunt','Cousin','First Cousin','Second Cousin','Great-Uncle','Great-Aunt','Cousin Once Removed',
  'Nephew','Niece','Grandnephew','Grandniece',
  'Father-in-law','Mother-in-law','Son-in-law','Daughter-in-law','Brother-in-law','Sister-in-law','Co-father-in-law','Co-mother-in-law',
  'Stepfather','Stepmother','Stepson','Stepdaughter','Stepbrother','Stepsister','Half-brother','Half-sister',
  'Great-grandfather','Great-grandmother','Great-grandson','Great-granddaughter','Great-great-grandfather','Great-great-grandmother',
  'Guardian','Adoptive Father','Adoptive Mother','Adopted Son','Adopted Daughter','Foster Father','Foster Mother','Foster Son','Foster Daughter','Godfather','Godmother','Godson','Goddaughter',
];

@Injectable()
export class LookupsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Returns relationship lookup options (defaults always included; DB can add custom ones). */
  async getRelationships() {
    const row = await (this.prisma as any).systemLookup.findUnique({ where: { key: 'relationships' } }).catch(() => null);
    const dbItems = Array.isArray(row?.itemsJson) ? row.itemsJson.filter((s: any) => String(s).trim()) : [];
    const merged = Array.from(new Set([...DEFAULT_RELATIONSHIPS, ...dbItems.map((s: any) => String(s).trim())]));
    return { key: 'relationships', items: merged };
  }

  /** Updates relationship lookup options (admin-configurable). */
  async updateRelationships(items: string[]) {
    const clean = Array.from(new Set((items || []).map((s) => String(s).trim()).filter(Boolean)));
    const row = await (this.prisma as any).systemLookup.upsert({
      where: { key: 'relationships' },
      create: { key: 'relationships', label: 'Family Relationships', itemsJson: clean },
      update: { label: 'Family Relationships', itemsJson: clean },
    });
    return { key: 'relationships', items: row.itemsJson as string[] };
  }

  /** Returns subscription plans (configurable lookup). */
  async getSubscriptionPlans() {
    const row = await (this.prisma as any).systemLookup.findUnique({ where: { key: 'subscription_plans' } }).catch(() => null);
    const items = Array.isArray(row?.itemsJson) && row.itemsJson.length ? row.itemsJson : DEFAULT_PLANS;
    return { key: 'subscription_plans', items };
  }

  /** Updates subscription plans (admin-configurable). */
  async updateSubscriptionPlans(items: any[]) {
    const clean = Array.isArray(items) ? items : [];
    const row = await (this.prisma as any).systemLookup.upsert({
      where: { key: 'subscription_plans' },
      create: { key: 'subscription_plans', label: 'Subscription Plans', itemsJson: clean },
      update: { label: 'Subscription Plans', itemsJson: clean },
    });
    return { key: 'subscription_plans', items: row.itemsJson as any[] };
  }
}
