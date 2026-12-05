/**
 * FamilyHub - apps/backend/src/modules/media/media.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';

class UploadDirectDto {
  @IsString() originalName!: string;
  @IsString() mimeType!: string;
  @IsString() dataBase64!: string;
}
class UploadUrlDto {
  @IsOptional() @IsString() filename?: string;
  @IsOptional() @IsString() originalName?: string;
  @IsString() mimeType!: string;
  @IsOptional() sizeBytes?: number;
  @IsOptional() @IsString() purpose?: string;
}
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { MediaService } from './media.service';

@Controller()
/** export class definition. */
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('families/:familyId/media/upload-url')
  createUploadUrl(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: UploadUrlDto) {
    return this.media.createUploadUrl(familyId, user.userId, body);
  }

  /** Direct photo/file upload (local dev storage). Accepts base64 data and stores as a ready MediaAsset. */
  @Post('families/:familyId/media/upload')
  uploadDirect(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: UploadDirectDto) {
    return this.media.uploadDirect(familyId, user.userId, body);
  }
  @Post('media/:mediaId/complete')
  complete(@Param('mediaId') mediaId: string, @CurrentUser() user: AuthUser) { return this.media.complete(mediaId, user.userId); }
  @Get('media/:mediaId')
  get(@Param('mediaId') mediaId: string, @CurrentUser() user: AuthUser) { return this.media.get(mediaId, user.userId); }
  @Get('families/:familyId/media')
  list(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) { return this.media.listFamily(familyId, user.userId); }
}
