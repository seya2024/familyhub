/**
 * FamilyHub - apps/backend/src/modules/audit/audit.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit.service';
@Global()
@Module({ providers: [AuditService], exports: [AuditService] })
/** export class definition. */
export class AuditModule {}
