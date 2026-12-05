/**
 * FamilyHub - apps/backend/src/infrastructure/prisma/prisma.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
/** export class definition. */
export class PrismaModule {}
