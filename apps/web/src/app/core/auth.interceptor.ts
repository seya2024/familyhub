/**
 * FamilyHub - apps/web/src/app/core/auth.interceptor.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { HttpInterceptorFn } from '@angular/common/http';

/** export const definition. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('fh_access_token');
  if (!token) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` }, withCredentials: true }));
};
