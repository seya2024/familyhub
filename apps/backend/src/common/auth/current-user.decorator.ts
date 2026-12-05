/**
 * FamilyHub - apps/backend/src/common/auth/current-user.decorator.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** export type definition. */
export type AuthUser = { userId: string; email?: string | null; isPlatformAdmin?: boolean };

/** export const definition. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const req = ctx.switchToHttp().getRequest();
  return req.user;
});
