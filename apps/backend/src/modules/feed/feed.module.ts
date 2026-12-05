/**
 * FamilyHub - apps/backend/src/modules/feed/feed.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { MembershipsModule } from '../memberships/memberships.module';
import { FeedController } from './feed.controller';
import { FeedService } from './feed.service';

@Module({
  imports: [MembershipsModule],
  controllers: [FeedController],
  providers: [FeedService],
})
/** export class definition. */
export class FeedModule {}
