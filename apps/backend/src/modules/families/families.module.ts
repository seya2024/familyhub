/**
 * FamilyHub - apps/backend/src/modules/families/families.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { MembershipsModule } from '../memberships/memberships.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { FamiliesController } from './families.controller';
import { FamiliesService } from './families.service';

@Module({
  imports: [MembershipsModule, NotificationsModule],
  controllers: [FamiliesController],
  providers: [FamiliesService],
  exports: [FamiliesService],
})
/** export class definition. */
export class FamiliesModule {}
