/**
 * FamilyHub - apps/backend/src/modules/media/media.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { MembershipsModule } from '../memberships/memberships.module';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
@Module({ imports: [MembershipsModule], controllers: [MediaController], providers: [MediaService], exports: [MediaService] })
/** export class definition. */
export class MediaModule {}
