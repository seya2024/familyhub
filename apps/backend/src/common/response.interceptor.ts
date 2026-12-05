/**
 * FamilyHub - apps/backend/src/common/response.interceptor.ts
 * Purpose: wraps successful responses in a consistent envelope.
 */
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map } from 'rxjs/operators';

/** Wraps successful API responses. */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  /** Intercepts handler response and wraps it. */
  intercept(_context: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(map((data) => (data && data.success === false ? data : { success: true, data })));
  }
}
