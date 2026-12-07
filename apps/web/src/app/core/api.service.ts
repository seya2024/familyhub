/**
 * FamilyHub - apps/web/src/app/core/api.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
/** Simple API wrapper around HttpClient so feature pages stay clean. */
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
/** export class definition. */
export class ApiService {
  constructor(private http: HttpClient) {}
  get<T>(url: string) { return this.http.get<T>(url, { withCredentials: true }); }
  post<T>(url: string, body: unknown) { return this.http.post<T>(url, body, { withCredentials: true }); }
  patch<T>(url: string, body: unknown) { return this.http.patch<T>(url, body, { withCredentials: true }); }
  put<T>(url: string, body: unknown) { return this.http.put<T>(url, body, { withCredentials: true }); }
  delete<T>(url: string) { return this.http.delete<T>(url, { withCredentials: true }); }
}
