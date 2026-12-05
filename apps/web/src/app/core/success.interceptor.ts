import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { UiService } from './ui.service';

/** Shows a global success toast for mutating API actions (reusable, centralized). */
export const successInterceptor: HttpInterceptorFn = (req, next) => {
  const ui = inject(UiService);
  const method = (req.method || 'GET').toUpperCase();
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  const url = req.url || '';
  // Skip noisy/background endpoints to avoid toast spam.
  const skip = /\/auth\/refresh|\/heartbeat|\/notifications\/unread-count|\/auth\/me$/.test(url);
  return next(req).pipe(
    tap({
      next: () => {
        if (!isMutation || skip) return;
        const msg = method === 'DELETE' ? 'Deleted successfully.'
          : method === 'POST' ? 'Saved successfully.'
          : 'Updated successfully.';
        ui.success('Success', msg);
      }
    })
  );
};
