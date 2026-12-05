import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';

const ALLOWED_PAYMENT_PROVIDERS = ['telebirr','bank_transfer','mpesa','dashen_super_app','manual'];

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService) {}

  // Plans (admin-managed, DB-driven; no hardcoded limits)
  async listPlans(publicOnly = true) {
    return (this.prisma as any).subscriptionPlan.findMany({
      where: publicOnly ? { isActive: true, isPublic: true } : {},
      include: { features: { orderBy: { featureName: 'asc' } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async getPlan(id: string) {
    const plan = await (this.prisma as any).subscriptionPlan.findUnique({ where: { id }, include: { features: true } });
    if (!plan) throw new NotFoundException('Plan not found');
    return plan;
  }

  async upsertPlan(actorUserId: string, dto: any, id?: string) {
    await this.assertPlatformAdmin(actorUserId);
    const data: any = {
      code: String(dto.code || '').trim().toLowerCase(),
      name: String(dto.name || '').trim(),
      description: dto.description?.trim() || null,
      priceCents: Number(dto.monthlyPriceCents ?? dto.priceCents ?? 0),
      monthlyPriceCents: Number(dto.monthlyPriceCents ?? dto.priceCents ?? 0),
      annualPriceCents: Number(dto.annualPriceCents ?? 0),
      currency: String(dto.currency || 'ETB').trim().toUpperCase(),
      interval: dto.interval === 'year' ? 'year' : 'month',
      isActive: dto.isActive !== false,
      isPublic: dto.isPublic !== false,
      sortOrder: Number(dto.sortOrder || 0),
      trialDays: Math.max(0, Number(dto.trialDays || 0)),
      limitsJson: dto.limitsJson && typeof dto.limitsJson === 'object' ? dto.limitsJson : {},
    };
    if (!data.code || !data.name) throw new BadRequestException('Plan code and name are required');
    const plan = id
      ? await (this.prisma as any).subscriptionPlan.update({ where: { id }, data })
      : await (this.prisma as any).subscriptionPlan.create({ data });
    // replace features when provided
    if (Array.isArray(dto.features)) {
      await (this.prisma as any).subscriptionPlanFeature.deleteMany({ where: { planId: plan.id } });
      for (const f of dto.features) {
        if (!String(f?.featureKey || '').trim()) continue;
        await (this.prisma as any).subscriptionPlanFeature.create({ data: {
          planId: plan.id,
          featureKey: String(f.featureKey).trim(),
          featureName: String(f.featureName || f.featureKey).trim(),
          description: f.description?.trim() || null,
          isEnabled: f.isEnabled !== false,
          limitValue: f.limitValue == null || f.limitValue === '' ? null : Number(f.limitValue),
          configJson: f.configJson && typeof f.configJson === 'object' ? f.configJson : {},
        }});
      }
    }
    return this.getPlan(plan.id);
  }

  // Family subscription (owner-managed, per family space)
  async getFamilySubscription(familyId: string, userId: string) {
    await this.memberships.requireActiveMembership(familyId, userId);
    return (this.prisma as any).familySubscription.findFirst({
      where: { familyId },
      include: { plan: { include: { features: true } }, payments: { orderBy: { createdAt: 'desc' }, take: 10 }, invoices: { orderBy: { createdAt: 'desc' }, take: 10 }, history: { orderBy: { createdAt: 'desc' }, take: 20 } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createFamilySubscription(familyId: string, userId: string, dto: { planId: string; billingInterval?: 'monthly'|'annual'; provider?: string; autoRenew?: boolean }) {
    await this.memberships.requireRole(familyId, userId, ['owner']);
    const plan = await this.getPlan(dto.planId);
    if (!plan.isActive) throw new BadRequestException('Plan is not active');
    const billingInterval = dto.billingInterval === 'annual' ? 'annual' : 'monthly';
    const provider = ALLOWED_PAYMENT_PROVIDERS.includes(String(dto.provider || 'manual')) ? String(dto.provider || 'manual') : 'manual';
    const now = new Date();
    const periodEnd = new Date(now);
    if (billingInterval === 'annual') periodEnd.setFullYear(periodEnd.getFullYear() + 1); else periodEnd.setMonth(periodEnd.getMonth() + 1);
    const amountCents = billingInterval === 'annual' ? Number(plan.annualPriceCents || 0) : Number(plan.monthlyPriceCents || plan.priceCents || 0);
    const trialEndsAt = plan.trialDays > 0 ? new Date(now.getTime() + plan.trialDays * 86400000) : null;
    const status = amountCents === 0 ? 'active' : (trialEndsAt ? 'trialing' : 'pending');
    const sub = await (this.prisma as any).familySubscription.create({ data: {
      familyId, planId: plan.id, status, billingInterval, startsAt: now, trialEndsAt,
      currentPeriodStart: now, currentPeriodEnd: periodEnd, nextBillingDate: amountCents === 0 ? null : periodEnd,
      expiresAt: amountCents === 0 ? null : periodEnd, autoRenew: !!dto.autoRenew, provider, createdByUserId: userId,
    }});
    await (this.prisma as any).subscriptionHistory.create({ data: { subscriptionId: sub.id, newPlanId: plan.id, newStatus: status, action: 'created', performedBy: userId, metadataJson: { billingInterval, amountCents, provider } } });
    // create pending invoice/payment record (no external gateway call)
    if (amountCents > 0) {
      const ref = 'SUB-' + Date.now() + '-' + Math.random().toString(36).slice(2,8).toUpperCase();
      const invNo = 'INV-' + Date.now() + '-' + Math.random().toString(36).slice(2,6).toUpperCase();
      await (this.prisma as any).subscriptionInvoice.create({ data: { subscriptionId: sub.id, invoiceNumber: invNo, amountCents, currency: plan.currency || 'ETB', taxAmountCents: 0, totalCents: amountCents, status: 'pending', dueAt: periodEnd, metadataJson: { provider } } });
      await (this.prisma as any).subscriptionPayment.create({ data: { subscriptionId: sub.id, paymentReference: ref, provider, amountCents, currency: plan.currency || 'ETB', status: 'pending', paymentMethod: provider, metadataJson: { note: 'Awaiting external payment integration/confirmation.' } } });
    }
    return this.getFamilySubscription(familyId, userId);
  }

  async cancelFamilySubscription(familyId: string, userId: string) {
    await this.memberships.requireRole(familyId, userId, ['owner']);
    const sub = await (this.prisma as any).familySubscription.findFirst({ where: { familyId }, orderBy: { createdAt: 'desc' } });
    if (!sub) throw new NotFoundException('Subscription not found');
    const updated = await (this.prisma as any).familySubscription.update({ where: { id: sub.id }, data: { status: 'canceled', canceledAt: new Date(), autoRenew: false } });
    await (this.prisma as any).subscriptionHistory.create({ data: { subscriptionId: sub.id, previousPlanId: sub.planId, newPlanId: sub.planId, previousStatus: sub.status, newStatus: 'canceled', action: 'canceled', performedBy: userId, metadataJson: {} } });
    return updated;
  }

  async reactivateFamilySubscription(familyId: string, userId: string) {
    await this.memberships.requireRole(familyId, userId, ['owner']);
    const sub = await (this.prisma as any).familySubscription.findFirst({ where: { familyId }, orderBy: { createdAt: 'desc' } });
    if (!sub) throw new NotFoundException('Subscription not found');
    const updated = await (this.prisma as any).familySubscription.update({ where: { id: sub.id }, data: { status: 'active', canceledAt: null } });
    await (this.prisma as any).subscriptionHistory.create({ data: { subscriptionId: sub.id, previousPlanId: sub.planId, newPlanId: sub.planId, previousStatus: sub.status, newStatus: 'active', action: 'reactivated', performedBy: userId, metadataJson: {} } });
    return updated;
  }

  async listFamilyInvoices(familyId: string, userId: string) {
    await this.memberships.requireActiveMembership(familyId, userId);
    const sub = await (this.prisma as any).familySubscription.findFirst({ where: { familyId }, orderBy: { createdAt: 'desc' } });
    if (!sub) return [];
    return (this.prisma as any).subscriptionInvoice.findMany({ where: { subscriptionId: sub.id }, orderBy: { createdAt: 'desc' } });
  }

  // Standalone feature/limit checks (not wired into other modules yet)
  async hasFeature(familyId: string, featureKey: string) {
    const sub = await (this.prisma as any).familySubscription.findFirst({ where: { familyId, status: { in: ['active','trialing'] } }, include: { plan: { include: { features: true } } }, orderBy: { createdAt: 'desc' } });
    if (!sub) return false;
    const f = (sub.plan?.features || []).find((x: any) => x.featureKey === featureKey);
    return !!f?.isEnabled;
  }

  async checkLimit(familyId: string, limitKey: string, currentValue: number) {
    const sub = await (this.prisma as any).familySubscription.findFirst({ where: { familyId, status: { in: ['active','trialing'] } }, include: { plan: { include: { features: true } } }, orderBy: { createdAt: 'desc' } });
    const limits = (sub?.plan?.limitsJson as any) || {};
    const max = limits[limitKey];
    if (max == null) return { allowed: true, max: null };
    return { allowed: Number(currentValue) < Number(max), max: Number(max) };
  }

  async adminOverview(actorUserId: string) {
    await this.assertPlatformAdmin(actorUserId);
    const [plans, subs, payments, invoices] = await Promise.all([
      (this.prisma as any).subscriptionPlan.count(),
      (this.prisma as any).familySubscription.groupBy({ by: ['status'], _count: { _all: true } }).catch(() => []),
      (this.prisma as any).subscriptionPayment.count().catch(() => 0),
      (this.prisma as any).subscriptionInvoice.count().catch(() => 0),
    ]);
    return { plans, subscriptionsByStatus: subs, payments, invoices, supportedProviders: ALLOWED_PAYMENT_PROVIDERS };
  }

  private async assertPlatformAdmin(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.isPlatformAdmin) throw new ForbiddenException('Platform admin required');
  }
}
