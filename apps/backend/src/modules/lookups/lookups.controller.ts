/**
 * FamilyHub - lookups controller.
 * Purpose: exposes configurable lookup/reference data endpoints.
 */
import { Body, Controller, ForbiddenException, Get, Put } from '@nestjs/common';
import { LookupsService } from './lookups.service';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';

@Controller('lookups')
export class LookupsController {
  constructor(private readonly lookups: LookupsService) {}

  /** Returns family relationship options. */
  @Get('relationships')
  relationships() {
    return this.lookups.getRelationships();
  }

  /** Updates family relationship options (platform admin). */
  @Put('relationships')
  updateRelationships(@CurrentUser() user: AuthUser, @Body() body: { items: string[] }) {
    if (!user?.isPlatformAdmin) throw new ForbiddenException('Platform admin required');
    return this.lookups.updateRelationships(body.items || []);
  }

  /** Returns subscription plans. */
  @Get('subscription-plans')
  plans() { return this.lookups.getSubscriptionPlans(); }

  /** Updates subscription plans (platform admin). */
  @Put('subscription-plans')
  updatePlans(@CurrentUser() user: AuthUser, @Body() body: { items: any[] }) {
    if (!user?.isPlatformAdmin) throw new ForbiddenException('Platform admin required');
    return this.lookups.updateSubscriptionPlans(body.items || []);
  }
}
