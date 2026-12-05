import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { EMPTY, from, switchMap } from 'rxjs';
import { UiService } from './ui.service';

/**
 * Global confirmation for mutating actions (reusable).
 * Uses the shared UiService confirmation modal so every action is confirmed consistently.
 */
export const confirmInterceptor: HttpInterceptorFn = (req, next) => {
  const ui = inject(UiService);
  const method = (req.method || 'GET').toUpperCase();
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  if (!isMutation) return next(req);

  const url = req.url || '';
  // Skip auth/session/noisy endpoints where a confirm would break flow.
  const skip = /\/auth\/(login|register|refresh|logout|google|change-password)$|\/heartbeat|\/notifications\/(unread-count|read-all)$|\/notifications\/[^/]+\/read$|\/users\/me\/heartbeat$/.test(url);
  if (skip) return next(req);
  if (req.headers.get('x-skip-confirm') === '1') return next(req);

  const isDelete = method === 'DELETE' || /\/archive$|\/delete$|\/remove$/.test(url);
  const isCreate = method === 'POST' && !/\/(update|edit|resend|cancel)$/.test(url);
  const title = isDelete ? 'Confirm delete' : isCreate ? 'Confirm action' : 'Confirm changes';
  const action = isDelete ? 'delete/archive this item' : isCreate ? 'proceed with this action' : 'save these changes';
  const confirmText = isDelete ? 'Yes, delete' : isCreate ? 'Yes, continue' : 'Yes, save';

  return from(ui.confirm(title, `Are you sure you want to ${action}?`, confirmText, 'Cancel', isDelete ? 'danger' : 'primary')).pipe(
    switchMap((ok) => (ok ? next(req) : EMPTY))
  );
};
