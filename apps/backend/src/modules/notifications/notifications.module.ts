/**
 * FamilyHub - apps/backend/src/modules/notifications/notifications.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Global, Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
@Global()
@Module({ controllers: [NotificationsController], providers: [NotificationsService], exports: [NotificationsService] })
/** export class definition. */
export class NotificationsModule {}
