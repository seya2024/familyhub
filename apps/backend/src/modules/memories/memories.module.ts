/**
 * FamilyHub - apps/backend/src/modules/memories/memories.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { MembershipsModule } from '../memberships/memberships.module';
import { MemoriesController } from './memories.controller';
import { MemoriesService } from './memories.service';
@Module({ imports: [MembershipsModule], controllers: [MemoriesController], providers: [MemoriesService] })
/** export class definition. */
export class MemoriesModule {}
