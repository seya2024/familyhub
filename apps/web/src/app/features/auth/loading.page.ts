import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

/** Google Workspace-inspired post-login initialization screen. */
@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="gw-loading" role="status" aria-live="polite" aria-label="Loading workspace">
    <div class="gw-card">
      <div class="gw-mark" aria-hidden="true">FH</div>
      <div class="gw-wordmark">FamilyHub</div>

      <div class="gw-progress" aria-hidden="true">
        <div class="gw-progress-bar"></div>
      </div>

      <div class="gw-message">{{message}}</div>
      <div class="gw-detail">{{detail}}</div>

      <div class="gw-error" *ngIf="error">
        <div style="margin-bottom:12px">{{error}}</div>
        <button class="gw-retry" (click)="run()">Try again</button>
      </div>
    </div>
    <div class="gw-footer">
      <span>Private</span><span class="dot">•</span><span>Secure</span><span class="dot">•</span><span>Family workspace</span>
    </div>
  </div>
  `,
  styles: [`
    .gw-loading{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#fff;padding:32px 24px;font-family:Roboto,'Segoe UI',Arial,sans-serif;color:#202124}
    .gw-card{width:min(420px,100%);text-align:center;padding:24px 16px;animation:gwFade .28s ease-out}
    .gw-mark{display:inline-flex;align-items:center;justify-content:center;width:88px;height:88px;border-radius:22px;background:#0F172A;color:#fff;box-shadow:0 12px 28px rgba(15,23,42,.18);margin:0 auto 22px;font-size:30px;font-weight:800;letter-spacing:-.5px}
    .gw-wordmark{font-size:28px;font-weight:400;letter-spacing:-.2px;color:#3c4043;margin-bottom:34px}
    .gw-progress{height:4px;width:220px;max-width:100%;background:#e8eaed;border-radius:999px;overflow:hidden;position:relative;margin:0 auto 28px}
    .gw-progress-bar{position:absolute;left:-40%;width:40%;height:100%;background:linear-gradient(90deg,#1a73e8 0%,#1a73e8 25%,#ea4335 25%,#ea4335 50%,#fbbc04 50%,#fbbc04 75%,#34a853 75%,#34a853 100%);border-radius:999px;animation:gwSlide 1.4s ease-in-out infinite}
    .gw-message{font-size:16px;color:#202124;min-height:24px;line-height:1.4;transition:opacity .2s ease}
    .gw-detail{font-size:13px;color:#5f6368;margin-top:10px;min-height:20px}
    .gw-error{margin-top:24px;font-size:13px;color:#d93025;background:#fce8e6;border:1px solid #f6cbc7;padding:14px 16px;border-radius:8px;text-align:left}
    .gw-retry{background:#1a73e8;color:#fff;border:none;padding:9px 18px;border-radius:6px;font-size:13px;font-weight:500;cursor:pointer}
    .gw-retry:hover{background:#1765cc}
    .gw-footer{margin-top:40px;font-size:12px;color:#80868b;display:flex;gap:10px;align-items:center}
    .gw-footer .dot{color:#bdc1c6}
    @keyframes gwSlide{0%{left:-40%}100%{left:100%}}
    @keyframes gwFade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
    @media (max-width:480px){.gw-wordmark{font-size:24px}.gw-progress{width:240px}}
  `]
})
export class LoadingPage implements OnInit {
  message = 'Signing you in...';
  detail = 'Please wait while we set up your workspace.';
  error = '';
  private steps = [
    'Signing you in...',
    'Verifying your account...',
    'Loading your workspace...',
    'Preparing your dashboard...',
    'Almost ready...'
  ];

  constructor(private auth: AuthService, private api: ApiService, private router: Router) {}

  ngOnInit() { this.run(); }

  run() {
    this.error = '';
    if (!localStorage.getItem('fh_access_token')) { this.router.navigateByUrl('/login'); return; }
    this.setStep(0, 'Checking your session.');

    // Real initialization (no artificial delay).
    this.auth.me().subscribe({
      next: (user: any) => {
        this.setStep(1, 'Account verified.');
        this.setStep(2, 'Loading family spaces and permissions.');
        forkJoin({
          families: this.api.get<any[]>('/api/v1/families').pipe(catchError(() => of([]))),
          notifications: this.api.get<any>('/api/v1/notifications/unread-count').pipe(catchError(() => of({ count: 0 })))
        }).subscribe({
          next: () => {
            this.setStep(3, 'Setting up your workspace.');
            this.setStep(4, 'Redirecting now.');
            const role = user?.role || (user?.isPlatformAdmin ? 'platform_admin' : 'member');
            this.router.navigateByUrl(role === 'platform_admin' ? '/admin' : '/families');
          },
          error: () => this.finishWithFallback(user)
        });
      },
      error: (e) => {
        const msg = e?.error?.message || e?.error?.error?.message || 'We could not verify your session.';
        this.error = msg + ' Please sign in again.';
        this.detail = 'Authentication initialization failed.';
        localStorage.removeItem('fh_access_token');
        localStorage.removeItem('fh_user');
        this.auth.user.set(null);
      }
    });
  }

  private finishWithFallback(user: any) {
    this.setStep(4, 'Redirecting now.');
    const role = user?.role || (user?.isPlatformAdmin ? 'platform_admin' : 'member');
    this.router.navigateByUrl(role === 'platform_admin' ? '/admin' : '/families');
  }

  private setStep(i: number, detail: string) {
    this.message = this.steps[Math.min(i, this.steps.length - 1)];
    this.detail = detail;
  }
}
