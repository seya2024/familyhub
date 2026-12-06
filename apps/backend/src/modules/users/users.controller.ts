/**
 * FamilyHub - apps/backend/src/modules/users/users.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { IsString } from 'class-validator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { UsersService } from './users.service';

class AvatarUploadDto {
  @IsString() originalName!: string;
  @IsString() mimeType!: string;
  @IsString() dataBase64!: string;
}

@Controller('users')
/** export class definition. */
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get('me') me(@CurrentUser() user: AuthUser) { return this.users.getMe(user.userId); }
  @Patch('me') update(@CurrentUser() user: AuthUser, @Body() body: { displayName?: string; bio?: string; locale?: string; timezone?: string; phone?: string; dateOfBirth?: string; address?: string; gender?: string }) { return this.users.updateMe(user.userId, body); }

  /** Heartbeat: marks the current user as online (presence). */
  @Post('me/heartbeat')
  heartbeat(@CurrentUser() user: AuthUser) { return this.users.heartbeat(user.userId); }

  /** Uploads current user's profile avatar. */
  @Post('me/avatar')
  uploadAvatar(@CurrentUser() user: AuthUser, @Body() body: AvatarUploadDto) { return this.users.uploadAvatar(user.userId, body); }
}
