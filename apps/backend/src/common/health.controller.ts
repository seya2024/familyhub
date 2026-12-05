/**
 * FamilyHub - apps/backend/src/common/health.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Controller, Get } from '@nestjs/common';
import { Public } from './auth/public.decorator';
import { PrismaService } from '../infrastructure/prisma/prisma.service';

@Controller('health')
/** export class definition. */
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('live')
  live() {
    return { status: 'ok' };
  }

  @Public()
  @Get('ready')
  /** Handles this operation. */
  async ready() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ready' };
  }
}
