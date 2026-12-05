/**
 * FamilyHub - apps/backend/src/modules/users/users.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
@Module({ controllers: [UsersController], providers: [UsersService], exports: [UsersService] })
/** export class definition. */
export class UsersModule {}
