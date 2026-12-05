import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { Public } from '../../common/auth/public.decorator';

@Controller()
export class SubscriptionsController {
  constructor(private readonly subs: SubscriptionsService) {}

  // Public plan catalog
  @Public()
  @Get('subscriptions/plans')
  listPlans() { return this.subs.listPlans(true); }

  @Public()
  @Get('subscriptions/plans/:id')
  getPlan(@Param('id') id: string) { return this.subs.getPlan(id); }

  // Admin plan management
  @Get('admin/subscriptions/overview')
  overview(@CurrentUser() user: AuthUser) { return this.subs.adminOverview(user.userId); }

  @Get('admin/subscriptions/plans')
  adminPlans(@CurrentUser() user: AuthUser) { return this.subs.listPlans(false); }

  @Post('admin/subscriptions/plans')
  createPlan(@CurrentUser() user: AuthUser, @Body() body: any) { return this.subs.upsertPlan(user.userId, body); }

  @Patch('admin/subscriptions/plans/:id')
  updatePlan(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: any) { return this.subs.upsertPlan(user.userId, body, id); }

  // Family owner subscription management (standalone)
  @Get('families/:familyId/subscription')
  getFamilySubscription(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) { return this.subs.getFamilySubscription(familyId, user.userId); }

  @Post('families/:familyId/subscriptions')
  createFamilySubscription(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: any) { return this.subs.createFamilySubscription(familyId, user.userId, body); }

  @Post('families/:familyId/subscription/cancel')
  cancel(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) { return this.subs.cancelFamilySubscription(familyId, user.userId); }

  @Post('families/:familyId/subscription/reactivate')
  reactivate(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) { return this.subs.reactivateFamilySubscription(familyId, user.userId); }

  @Get('families/:familyId/invoices')
  invoices(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) { return this.subs.listFamilyInvoices(familyId, user.userId); }
}
