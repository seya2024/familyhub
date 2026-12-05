/**
 * FamilyHub - apps/backend/src/modules/families/families.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { FamiliesService } from './families.service';

@Controller('families')
/** export class definition. */
export class FamiliesController {
  constructor(private readonly families: FamiliesService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: { name: string; description?: string }) {
    return this.families.create(user.userId, body);
  }

  @Get()
  listMine(@CurrentUser() user: AuthUser) {
    return this.families.listMine(user.userId);
  }

  @Get(':familyId')
  get(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) {
    return this.families.getById(familyId, user.userId);
  }

  @Patch(':familyId')
  update(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: { name?: string; description?: string }) {
    return this.families.update(familyId, user.userId, body);
  }

  @Post(':familyId/archive')
  archive(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) {
    return this.families.archive(familyId, user.userId);
  }

  @Post(':familyId/activate')
  activate(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) {
    return this.families.activate(familyId, user.userId);
  }

  @Post(':familyId/transfer-ownership')
  transferOwnership(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: { targetMembershipId: string }) {
    return this.families.transferOwnership(familyId, user.userId, body.targetMembershipId);
  }

  @Get(':familyId/search')
  search(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Query('q') q = '') {
    return this.families.searchFamily(familyId, user.userId, q);
  }

  @Get(':familyId/export')
  exportData(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) {
    return this.families.exportFamily(familyId, user.userId);
  }

  @Get(':familyId/on-this-day')
  onThisDay(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) {
    return this.families.onThisDay(familyId, user.userId);
  }

  @Post(':familyId/report')
  report(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: { targetType: string; targetId?: string; reason: string }) {
    return this.families.reportIssue(familyId, user.userId, body);
  }
}
