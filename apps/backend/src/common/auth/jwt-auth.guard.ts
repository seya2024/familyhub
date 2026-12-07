/**
 * Global JWT authentication guard.
 *
 * Purpose:
 * - Protects API endpoints by default (JWT required).
 * - Allows explicit opt-out for public routes marked with @Public().
 *
 * Security note:
 * - Any endpoint without @Public() is treated as authenticated by default.
 */
import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from './public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  /**
   * Allow public routes; otherwise delegate to Passport JWT validation.
   * Checks both method-level and controller-level metadata.
   */
  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    return super.canActivate(context);
  }
}
