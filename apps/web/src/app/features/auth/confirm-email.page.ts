import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#F7F9FC">
    <div style="max-width:520px;width:100%;background:#fff;border:1px solid #E6EBF2;border-radius:20px;padding:28px;box-shadow:0 10px 30px rgba(15,23,42,.06)">
      <div style="font-size:12px;font-weight:700;color:#1F6FEB;margin-bottom:8px">Email confirmation</div>
      <h1 style="margin:0 0 10px 0;font-size:28px;color:#183B73">Confirm your email</h1>
      <p style="color:#5B6472;line-height:1.7" *ngIf="loading">Checking your confirmation link...</p>
      <p style="color:#166534;line-height:1.7" *ngIf="!loading && ok">{{message}}</p>
      <p style="color:#B91C1C;line-height:1.7" *ngIf="!loading && !ok">{{message}}</p>
      <a routerLink="/login" style="display:inline-block;margin-top:16px;color:#1F6FEB;font-weight:700;text-decoration:none">Go to sign in</a>
    </div>
  </div>`
})
export class ConfirmEmailPage implements OnInit {
  loading = true; ok = false; message = '';
  constructor(private route: ActivatedRoute, private api: ApiService) {}
  ngOnInit() {
    const token = this.route.snapshot.queryParamMap.get('token') || '';
    if (!token) { this.loading = false; this.ok = false; this.message = 'Confirmation token is missing.'; return; }
    this.api.get<any>('/api/v1/auth/confirm-email?token=' + encodeURIComponent(token)).subscribe({
      next: (r:any) => { this.loading = false; this.ok = true; this.message = r?.message || 'Email confirmed successfully.'; },
      error: (e:any) => { this.loading = false; this.ok = false; this.message = e?.error?.message || e?.error?.error?.message || 'Invalid or expired confirmation link.'; }
    });
  }
}
