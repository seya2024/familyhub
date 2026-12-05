/**
 * FamilyHub - apps/backend/src/infrastructure/prisma/prisma.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
/** export class definition. */
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  /** Handles this operation. */
  async onModuleInit() {
    await this.$connect();
  }

  /** Handles this operation. */
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
