/**
 * FamilyHub - apps/backend/src/modules/memories/memories.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { MemoriesService } from './memories.service';
@Controller()
/** export class definition. */
export class MemoriesController {
  constructor(private readonly memories: MemoriesService) {}
  @Get('families/:familyId/memories') list(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) { return this.memories.list(familyId, user.userId); }
  @Post('families/:familyId/memories') create(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: any) { return this.memories.create(familyId, user.userId, body); }
  @Get('memories/:memoryId') get(@Param('memoryId') id: string, @CurrentUser() user: AuthUser) { return this.memories.get(id, user.userId); }
}
