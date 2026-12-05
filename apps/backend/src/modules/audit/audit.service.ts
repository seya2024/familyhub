/**
 * FamilyHub - apps/backend/src/modules/audit/audit.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
/** export class definition. */
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}
  log(data: { familyId?: string; actorUserId?: string; action: string; targetType?: string; targetId?: string; outcome?: string; metadataJson?: any; ip?: string; traceId?: string }) {
    return this.prisma.auditLog.create({ data: { ...data, outcome: data.outcome ?? 'success', metadataJson: data.metadataJson ?? {} } });
  }
  list(familyId?: string) { return this.prisma.auditLog.findMany({ where: familyId ? { familyId } : {}, orderBy: { createdAt: 'desc' }, take: 200 }); }
}
