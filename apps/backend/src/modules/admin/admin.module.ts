/**
 * FamilyHub - apps/backend/src/modules/admin/admin.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
@Module({ controllers: [AdminController], providers: [AdminService] })
/** export class definition. */
export class AdminModule {}
