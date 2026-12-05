/**
 * FamilyHub - apps/backend/src/modules/messaging/messaging.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MembershipsModule } from '../memberships/memberships.module';
import { MessagingController } from './messaging.controller';
import { MessagingService } from './messaging.service';
import { RealtimeGateway } from './realtime.gateway';
@Module({ imports: [MembershipsModule, JwtModule.register({ secret: process.env.JWT_ACCESS_SECRET || 'dev-secret' })], controllers: [MessagingController], providers: [MessagingService, RealtimeGateway], exports: [RealtimeGateway] })
/** export class definition. */
export class MessagingModule {}
