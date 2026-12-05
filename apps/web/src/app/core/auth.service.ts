/**
 * FamilyHub - apps/web/src/app/core/auth.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from './api.service';
import { tap } from 'rxjs';

@Injectable({ providedIn: 'root' })
/** export class definition. */
export class AuthService {
  user = signal<any>(null);
  constructor(private api: ApiService, private router: Router) {
    const raw = localStorage.getItem('fh_user');
    if (raw) this.user.set(JSON.parse(raw));
  }
  register(payload: any) { return this.api.post<any>('/api/v1/auth/register', payload).pipe(tap((r) => this.setSession(r))); }
  login(payload: any) { return this.api.post<any>('/api/v1/auth/login', payload).pipe(tap((r) => this.setSession(r))); }
  logout() { localStorage.removeItem('fh_access_token'); localStorage.removeItem('fh_user'); this.user.set(null); this.router.navigateByUrl('/login'); }
  google(credential: string) { return this.api.post<any>('/api/v1/auth/google', { credential }).pipe(tap((r) => this.setSession(r))); }
  googleConfig() { return this.api.get<any>('/api/v1/auth/google/config'); }
  me() { return this.api.get<any>('/api/v1/auth/me').pipe(tap((u) => { this.user.set(u); localStorage.setItem('fh_user', JSON.stringify(u)); })); }
  private setSession(r: any) { localStorage.setItem('fh_access_token', r.accessToken); localStorage.setItem('fh_user', JSON.stringify(r.user)); this.user.set(r.user); }
  get isLoggedIn() { return !!localStorage.getItem('fh_access_token'); }
}
