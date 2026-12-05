import { CanActivate, ExecutionContext, Injectable, HttpException, HttpStatus } from '@nestjs/common';

/**
 * Simple in-memory rate limiter (standalone, no external deps).
 * Applies per IP + route bucket to reduce abuse without affecting normal usage.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();
  private readonly limit = Number(process.env.RATE_LIMIT_MAX || 120); // requests
  private readonly windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000); // per minute

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const method = String(req?.method || 'GET').toUpperCase();
    const url = String(req?.originalUrl || req?.url || '');

    // Skip health checks and preflight
    if (method === 'OPTIONS' || url.startsWith('/api/v1/health')) return true;

    const ip = String(req?.ip || req?.headers?.['x-forwarded-for'] || 'unknown');
    const key = `${ip}:${method}:${url.split('?')[0]}`;
    const now = Date.now();
    const entry = this.hits.get(key);

    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      this.setHeaders(res, this.limit - 1, now + this.windowMs);
      return true;
    }

    entry.count += 1;
    const remaining = Math.max(0, this.limit - entry.count);
    this.setHeaders(res, remaining, entry.resetAt);

    if (entry.count > this.limit) {
      throw new HttpException('Too many requests. Please try again later.', HttpStatus.TOO_MANY_REQUESTS);
    }
    return true;
  }

  private setHeaders(res: any, remaining: number, resetAt: number) {
    try {
      res.setHeader('X-RateLimit-Limit', String(this.limit));
      res.setHeader('X-RateLimit-Remaining', String(remaining));
      res.setHeader('X-RateLimit-Reset', String(Math.ceil(resetAt / 1000)));
    } catch {}
  }
}
