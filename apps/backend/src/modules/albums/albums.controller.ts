/**
 * FamilyHub - apps/backend/src/modules/albums/albums.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { AlbumsService } from './albums.service';
@Controller()
/** export class definition. */
export class AlbumsController {
  constructor(private readonly albums: AlbumsService) {}
  @Get('families/:familyId/albums') list(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) { return this.albums.list(familyId, user.userId); }
  @Post('families/:familyId/albums') create(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: { title: string; description?: string }) { return this.albums.create(familyId, user.userId, body); }
  @Get('albums/:albumId') get(@Param('albumId') albumId: string, @CurrentUser() user: AuthUser) { return this.albums.get(albumId, user.userId); }
  @Post('albums/:albumId/media') addMedia(@Param('albumId') albumId: string, @CurrentUser() user: AuthUser, @Body() body: { mediaAssetId: string }) { return this.albums.addMedia(albumId, user.userId, body.mediaAssetId); }
}
