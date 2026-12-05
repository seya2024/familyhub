/**
 * FamilyHub - apps/backend/src/app.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { FamiliesModule } from './modules/families/families.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { InvitationsModule } from './modules/invitations/invitations.module';
import { FeedModule } from './modules/feed/feed.module';
import { MediaModule } from './modules/media/media.module';
import { AlbumsModule } from './modules/albums/albums.module';
import { MemoriesModule } from './modules/memories/memories.module';
import { EventsModule } from './modules/events/events.module';
import { MessagingModule } from './modules/messaging/messaging.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AdminModule } from './modules/admin/admin.module';
import { LookupsModule } from './modules/lookups/lookups.module';
import { PoliciesModule } from './modules/policies/policies.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { SystemConfigModule } from './modules/system-config/system-config.module';
import { PolicyEnforcementGuard } from './common/auth/policy-enforcement.guard';
import { AuditModule } from './modules/audit/audit.module';
import { HealthController } from './common/health.controller';
import { APP_GUARD } from '@nestjs/core';
import { RateLimitGuard } from './common/security/rate-limit.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditModule,
    AuthModule,
    UsersModule,
    FamiliesModule,
    MembershipsModule,
    InvitationsModule,
    FeedModule,
    MediaModule,
    AlbumsModule,
    MemoriesModule,
    EventsModule,
    MessagingModule,
    NotificationsModule,
    AdminModule,
    LookupsModule,
    PoliciesModule,
    SubscriptionsModule,
    SystemConfigModule,
  ],
  controllers: [HealthController],
})
/** export class definition. */
export class AppModule {}
