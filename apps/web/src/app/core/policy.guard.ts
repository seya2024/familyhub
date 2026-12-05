import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ApiService } from './api.service';
import { map, catchError, of } from 'rxjs';

export const policyAcceptGuard: CanActivateFn = () => {
  const api = inject(ApiService);
  const router = inject(Router);
  return api.get<any>('/api/v1/users/me/policy-status').pipe(
    map((s) => (s?.complete ? true : router.createUrlTree(['/policies/accept']))),
    catchError(() => of(true)) // do not lock out on transient errors
  );
};
