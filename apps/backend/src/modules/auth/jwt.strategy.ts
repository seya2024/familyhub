/**
 * JWT strategy (access token validation).
 *
 * Purpose:
 * - Extracts Bearer token from Authorization header.
 * - Verifies signature and expiration using configured secret.
 * - Maps JWT payload into request.user for controllers/services.
 */
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      // Expect "Authorization: Bearer <token>".
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      // Reject expired tokens automatically.
      ignoreExpiration: false,
      // Require a real secret in production; dev fallback keeps local setup easy.
      secretOrKey: (() => {
        const secret = config.get<string>('JWT_ACCESS_SECRET');
        if (secret) return secret;
        if ((process.env.NODE_ENV || 'development') === 'production') throw new Error('JWT_ACCESS_SECRET is required in production');
        return 'dev-only-change-me-access-secret';
      })(),
    });
  }

  /**
   * Attach minimal trusted identity fields to request.user.
   * Note: role/status changes may require token refresh/expiry to take effect.
   */
  async validate(payload: { sub: string; email?: string; isPlatformAdmin?: boolean }) {
    return { userId: payload.sub, email: payload.email, isPlatformAdmin: payload.isPlatformAdmin };
  }
}
