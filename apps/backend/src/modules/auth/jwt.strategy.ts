/**
 * FamilyHub - apps/backend/src/modules/auth/jwt.strategy.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
/** export class definition. */
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET') ?? 'change-me-access-secret',
    });
  }

  /** Handles this operation. */
  async validate(payload: { sub: string; email?: string; isPlatformAdmin?: boolean }) {
    return { userId: payload.sub, email: payload.email, isPlatformAdmin: payload.isPlatformAdmin };
  }
}
