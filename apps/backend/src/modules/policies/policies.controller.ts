import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { Public } from '../../common/auth/public.decorator';
import { PoliciesService } from './policies.service';

@Controller()
export class PoliciesController {
  constructor(private readonly policies: PoliciesService) {}

  @Public()
  @Get('policies')
  list() { return this.policies.list(); }

  @Public()
  @Get('policies/:code')
  get(@Param('code') code: string) { return this.policies.get(code); }

  @Public()
  @Get('policies/:code/versions')
  versions(@Param('code') code: string) { return this.policies.versions(code); }

  @Get('users/me/policy-status')
  status(@CurrentUser() user: AuthUser) { return this.policies.status(user.userId); }

  @Get('users/me/policy-acceptances')
  mine(@CurrentUser() user: AuthUser) { return this.policies.myAcceptances(user.userId); }

  @Post('users/me/policy-acceptances')
  acceptBody(@CurrentUser() user: AuthUser, @Body() body: { policyKey?: string; code?: string }) {
    return this.policies.accept(user.userId, body.policyKey || body.code || '');
  }

  // Backward-compatible route used by the web page.
  @Get('policies/acceptances/me')
  mineCompat(@CurrentUser() user: AuthUser) { return this.policies.myAcceptances(user.userId); }

  @Post('policies/:key/accept')
  accept(@Param('key') key: string, @CurrentUser() user: AuthUser) { return this.policies.accept(user.userId, key); }

  @Get('admin/policies')
  adminList() { return this.policies.list(); }

  @Get('admin/policies/acceptance-report')
  adminReport() { return this.policies.acceptanceReport(); }
}
