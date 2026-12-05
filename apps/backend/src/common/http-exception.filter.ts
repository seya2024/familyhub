/**
 * FamilyHub - apps/backend/src/common/http-exception.filter.ts
 * Purpose: global HTTP exception filter that returns a consistent API error envelope.
 */
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';

/** Global exception filter for consistent error responses. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  /** Handles thrown exceptions and formats the API response. */
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<any>();
    const req = ctx.getRequest<any>();
    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const payload = isHttp ? (exception.getResponse() as any) : null;
    const message = typeof payload === 'string' ? payload : payload?.message || 'Internal server error';
    res.status(status).json({
      success: false,
      statusCode: status,
      message,
      error: {
        code: payload?.code || `HTTP_${status}`,
        message,
        details: payload?.details ?? null,
        path: req?.originalUrl,
        timestamp: new Date().toISOString(),
      },
    });
  }
}
