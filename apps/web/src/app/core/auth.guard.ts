import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

/** Simple auth guard: requires an access token. */
export const authGuard: CanActivateFn = () => {
  const token = localStorage.getItem('fh_access_token');
  if (token) return true;
  return inject(Router).createUrlTree(['/login']);
};
