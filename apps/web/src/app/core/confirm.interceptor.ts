import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { EMPTY, from, switchMap } from 'rxjs';
import { UiService } from './ui.service';

/** Global confirmation for mutating actions (reusable). Skips auth/session/noisy endpoints. */
export const confirmInterceptor: HttpInterceptorFn = (req, next) => {
  const ui = inject(UiService);
  const method = (req.method || 'GET').toUpperCase();
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  if (!isMutation) return next(req);

  const url = req.url || '';
  // Skip endpoints where confirmation would break auth/session flow.
  const skip = /\/auth\/(login|register|refresh|logout|google|change-password)$|\/heartbeat|\/notifications\/(unread-count|read-all|.*\/read)$|\/invitations\/.*\/(accept|preview)$|\/users\/me\/heartbeat$/.test(url);
  if (skip) return next(req);

  // Allow callers to opt out for special cases.
  if (req.headers.get('x-skip-confirm') === '1') return next(req);

  const action = method === 'DELETE' ? 'delete this item'
    : method === 'POST' ? 'continue with this action'
    : 'save these changes';

  return from(ui.confirm('Please confirm', `Are you sure you want to ${action}?`, 'Yes, continue', 'Cancel', method === 'DELETE' ? 'danger' : 'primary')).pipe(
    switchMap((ok) => ok ? next(req) : EMPTY)
  );
};
