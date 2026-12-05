/**
 * FamilyHub - apps/backend/src/modules/albums/albums.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { MembershipsModule } from '../memberships/memberships.module';
import { AlbumsController } from './albums.controller';
import { AlbumsService } from './albums.service';
@Module({ imports: [MembershipsModule], controllers: [AlbumsController], providers: [AlbumsService] })
/** export class definition. */
export class AlbumsModule {}
