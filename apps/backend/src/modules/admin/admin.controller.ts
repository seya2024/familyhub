/**
 * FamilyHub - apps/backend/src/modules/admin/admin.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { AdminService } from './admin.service';
@Controller('admin')
/** export class definition. */
export class AdminController {
  constructor(private readonly admin: AdminService) {}
  @Get('dashboard') dashboard(@CurrentUser() user: AuthUser) { return this.admin.dashboard(user); }
  @Get('users') users(@CurrentUser() user: AuthUser) { return this.admin.users(user); }
  @Get('families') families(@CurrentUser() user: AuthUser) { return this.admin.families(user); }
  @Get('audit-logs') audit(@CurrentUser() user: AuthUser) { return this.admin.audit(user); }
  @Get('user-accounts') userAccounts(@CurrentUser() user: AuthUser) { return this.admin.userAccounts(user); }
  @Patch('users/:userId/status') setUserStatus(@CurrentUser() user: AuthUser, @Param('userId') userId: string, @Body() body: { status: 'active' | 'suspended' }) { return this.admin.setUserStatus(user, userId, body.status); }
}
