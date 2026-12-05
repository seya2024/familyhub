import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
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

  @Get('policies/acceptances/me')
  mineCompat(@CurrentUser() user: AuthUser) { return this.policies.myAcceptances(user.userId); }

  @Post('policies/:key/accept')
  accept(@Param('key') key: string, @CurrentUser() user: AuthUser) { return this.policies.accept(user.userId, key); }

  // Admin (Phase 1 baseline)
  @Get('admin/policies')
  adminList() { return this.policies.adminList(); }

  @Get('admin/policies/acceptance-report')
  adminReport() { return this.policies.acceptanceReport(); }

  @Get('admin/policies/:id')
  adminGet(@Param('id') id: string) { return this.policies.adminGet(id); }

  @Post('admin/policies')
  create(@Body() body: any) { return this.policies.createPolicy(body); }

  @Patch('admin/policies/:id')
  update(@Param('id') id: string, @Body() body: any) { return this.policies.updatePolicy(id, body); }

  @Post('admin/policies/:id/versions')
  createVersion(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() body: any) { return this.policies.createVersion(id, body, user.userId); }

  @Post('admin/policies/:id/publish')
  publish(@Param('id') id: string, @Body() body: { versionId: string }) { return this.policies.publishVersion(id, body.versionId); }

  @Get('admin/policies/:id/acceptance-report')
  adminPolicyReport(@Param('id') id: string) { return this.policies.acceptanceReport(); }
}
