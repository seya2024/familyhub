/**
 * FamilyHub - apps/backend/src/modules/invitations/invitations.module.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Module } from '@nestjs/common';
import { MembershipsModule } from '../memberships/memberships.module';
import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';

@Module({
  imports: [MembershipsModule],
  controllers: [InvitationsController],
  providers: [InvitationsService],
})
/** export class definition. */
export class InvitationsModule {}
