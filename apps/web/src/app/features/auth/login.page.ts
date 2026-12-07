import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { UiService } from '../../core/ui.service';
import { LanguageService } from '../../core/language.service';

declare const google: any;

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="auth-wrap">
    <div class="auth-hero" style="background-image:linear-gradient(180deg, rgba(24,59,115,.72), rgba(24,59,115,.78)), url('/family.png');background-size:cover;background-position:center;">
      <div>
        <div class="brand" style="margin-bottom:18px"><div class="brand-mark" style="width:42px;height:42px;border-radius:14px">FH</div><div><div class="brand-name" style="color:#fff">FamilyHub</div><div class="brand-sub" style="color:rgba(255,255,255,.8)">{{lang.t('privatePlatform')}}</div></div></div>
        <div class="eyebrow">{{lang.t('privateInvitationOnly')}}</div>
        <h1 style="font-size:34px;line-height:1.2">{{lang.t('heroTitle')}}</h1>
        <p>{{lang.t('heroDesc')}}</p>
      </div>
      <div class="hero-points">
        <div class="hero-point"><div class="hero-point-icon">🔒</div><div><div style="font-weight:700">{{lang.t('privateByDesign')}}</div><div class="meta" style="color:rgba(255,255,255,.82)">{{lang.t('privateByDesignDesc')}}</div></div></div>
        <div class="hero-point"><div class="hero-point-icon">📸</div><div><div style="font-weight:700">{{lang.t('memoriesThatLast')}}</div><div class="meta" style="color:rgba(255,255,255,.82)">{{lang.t('memoriesThatLastDesc')}}</div></div></div>
        <div class="hero-point"><div class="hero-point-icon">💬</div><div><div style="font-weight:700">{{lang.t('stayConnected')}}</div><div class="meta" style="color:rgba(255,255,255,.82)">{{lang.t('stayConnectedDesc')}}</div></div></div>
      </div>
    </div>

    <div class="auth-panel">
      <div class="auth-card" style="border:1px solid #E6EBF2;border-top:4px solid #2F80ED;box-shadow:0 0 0 1px rgba(47,128,237,.08), 0 20px 50px rgba(15,23,42,.08);border-radius:24px;padding:34px 34px 28px;background:linear-gradient(180deg,#FFFFFF 0%,#FBFCFF 100%)">
        <div class="lang-switch" style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:10px">
          <button type="button" *ngFor="let o of lang.options" (click)="lang.setLang(o.code)" [style.background]="lang.lang()===o.code ? '#1F6FEB' : '#F3F6FA'" [style.color]="lang.lang()===o.code ? '#fff' : '#334155'" style="border:1px solid #D7DFEA;border-radius:8px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer">{{o.label}}</button>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:10px;margin-bottom:18px;text-align:center">
          <img src="/family-logo.svg" alt="FamilyHub logo" style="width:56px;height:56px;border-radius:16px;box-shadow:0 8px 18px rgba(47,128,237,.22)">
          <div>
            <div style="font-size:16px;font-weight:800;color:#183B73;letter-spacing:-.01em">FamilyHub</div>
            <div style="display:inline-flex;align-items:center;gap:8px;padding:4px 10px;border-radius:999px;background:#F3F7FF;border:1px solid #E3ECFA;color:#1F6FEB;font-size:10px;font-weight:700;margin-top:6px">{{lang.t('privatePlatform')}}</div>
          </div>
        </div>
        <h2 style="font-size:12px;letter-spacing:0;margin:0 0 6px;text-align:center">{{lang.t('welcomeBack')}}</h2>
        <p class="sub" style="margin-bottom:24px;color:#6B7280;text-align:center">{{lang.t('signInToContinue')}}. {{lang.t('signInDesc')}}</p>

        <form (ngSubmit)="submit()" class="stack">
          <div class="field"><label class="label">{{lang.t('emailOrPhoneLabel')}}</label><input class="input" [(ngModel)]="email" name="email" type="text" placeholder="you@example.com or +251..." required></div>
          <div class="field"><label class="label">{{lang.t('password')}}</label>
            <div style="position:relative">
              <input class="input" [(ngModel)]="password" name="password" [type]="showPassword ? 'text' : 'password'" placeholder="{{lang.t('enterPassword')}}" required style="padding-right:44px">
              <button type="button" (click)="showPassword=!showPassword" [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);border:none;background:transparent;cursor:pointer;color:#6B7280;padding:4px;display:flex;align-items:center">
                <svg *ngIf="!showPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.7"/></svg>
                <svg *ngIf="showPassword" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l18 18"/><path d="M10.6 6.3A12.6 12.6 0 0 1 12 6c6.5 0 10 6 10 6a17.7 17.7 0 0 1-3.8 4.4M9.5 9.6A2.7 2.7 0 0 0 12 14.7c.6 0 1.1-.2 1.6-.5M6.2 6.3C2.8 8.2 2 12 2 12s3.5 6 10 6c1.7 0 3.2-.4 4.6-1"/></svg>
              </button>
            </div>
          </div>
          <div style="text-align:right;margin:-4px 0 6px 0"><button type="button" (click)="forgotMode=true; resetMode=false; error=''; info=''" style="background:none;border:none;color:#1F6FEB;font-size:13px;font-weight:600;cursor:pointer;padding:0">{{lang.t('forgotPassword')}}</button></div>
          <button class="btn btn-primary" type="button" (click)="submit()" [disabled]="loading" style="width:100%;padding:14px 16px;display:inline-flex;align-items:center;justify-content:center;gap:10px;border-radius:12px;box-shadow:0 10px 24px rgba(31,111,235,.22);font-weight:700"><span *ngIf="loading" style="width:16px;height:16px;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:999px;display:inline-block;animation:fh-spin .8s linear infinite"></span>{{loading ? lang.t('signingIn') : lang.t('signIn')}}</button>
          <div class="error" *ngIf="error">{{error}}</div>
        </form>

        <div *ngIf="forgotMode" style="margin-top:16px;padding:14px;border:1px solid #E6EBF2;border-radius:12px;background:#FAFCFF">
          <div style="font-weight:700;color:#183B73;margin-bottom:6px">{{lang.t('forgotPasswordQ')}}</div>
          <div class="meta" style="margin-bottom:10px">{{lang.t('forgotPasswordDesc')}}</div>
          <input class="input" [(ngModel)]="resetEmail" name="resetEmail" type="email" placeholder="you@example.com" style="margin-bottom:10px">
          <div class="row" style="gap:8px">
            <button class="btn btn-primary" type="button" (click)="sendResetLink()" [disabled]="loading">{{loading ? lang.t('sending') : lang.t('sendResetLink')}}</button>
            <button class="btn btn-secondary" type="button" (click)="forgotMode=false; resetMode=false">{{lang.t('cancel')}}</button>
          </div>
          <div *ngIf="resetDevLink" class="meta" style="margin-top:10px;word-break:break-all">Dev link: <a [href]="resetDevLink">{{resetDevLink}}</a></div>
        </div>

        <div *ngIf="resetMode" style="margin-top:16px;padding:14px;border:1px solid #E6EBF2;border-radius:12px;background:#FAFCFF">
          <div style="font-weight:700;color:#183B73;margin-bottom:6px">{{lang.t('resetPassword')}}</div>
          <input class="input" [(ngModel)]="resetToken" name="resetToken" type="text" [placeholder]="lang.t('resetToken')" style="margin-bottom:10px">
          <input class="input" [(ngModel)]="newPassword" name="newPassword" type="password" [placeholder]="lang.t('newPassword')" style="margin-bottom:10px">
          <div class="row" style="gap:8px">
            <button class="btn btn-primary" type="button" (click)="doResetPassword()" [disabled]="loading">{{loading ? lang.t('sending') : lang.t('resetPassword')}}</button>
            <button class="btn btn-secondary" type="button" (click)="resetMode=false; forgotMode=false">{{lang.t('cancel')}}</button>
          </div>
        </div>
        <div class="success" *ngIf="info" style="margin-top:10px;color:#166534">{{info}}</div>

        <div style="display:flex;align-items:center;gap:12px;margin:14px 0"><div style="flex:1;height:1px;background:var(--border)"></div><div class="meta">{{lang.t('or')}}</div><div style="flex:1;height:1px;background:var(--border)"></div></div>

        <button type="button" class="btn btn-secondary" style="width:100%;padding:13px 16px;justify-content:center;gap:10px;margin-bottom:10px;border-radius:12px;background:#fff;border:1px solid #D7DFEA;box-shadow:0 2px 8px rgba(15,23,42,.04)" (click)="googleSignIn()">
          <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true" style="display:block;flex:0 0 22px">
            <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
            <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
            <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
            <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
          </svg>
          <span>{{googleEnabled ? lang.t('continueGoogle') : lang.t('continueGoogle') + ' (' + lang.t('setupRequired') + ')'}}</span>
        </button>
        <div id="googleBtnHost" style="display:flex;justify-content:center;margin-bottom:10px"></div>
        <div class="meta" *ngIf="googleChecked && !googleEnabled" style="margin:-4px 0 12px 0;text-align:center">{{lang.t('setupRequired')}}: GOOGLE_CLIENT_ID</div>

        <div class="auth-footer" style="margin-top:20px;padding-top:16px;border-top:1px solid #EDF1F6;color:#6B7280">{{lang.t('dontHaveAccount')}} <a [routerLink]="['/register']" [queryParams]="returnUrl !== '/welcome' ? {returnUrl:returnUrl} : null" style="font-weight:700">{{lang.t('signUp')}}</a></div>
      </div>
    </div>
  </div>`
})
export class LoginPage implements OnInit {
  email = ''; password = ''; loading = false; error = ''; showPassword = false;
  googleEnabled = false; googleChecked = false; googleClientId = '';
  returnUrl = '/welcome';
  forgotMode=false; resetMode=false; resetEmail=''; resetToken=''; newPassword=''; info=''; resetDevLink='';
  constructor(private auth: AuthService, private router: Router, private route: ActivatedRoute, private ui: UiService, public lang: LanguageService) { this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/welcome'; }
  ngOnInit() {
    const token = this.route.snapshot.queryParamMap.get('resetToken') || '';
    if (token) { this.resetMode = true; this.resetToken = token; }
    this.auth.googleConfig().subscribe({ next: (r:any) => { this.googleEnabled = !!r?.enabled; this.googleClientId = r?.clientId || ''; this.googleChecked = true; if (this.googleEnabled) this.maybeRenderGoogle(); }, error: () => { this.googleChecked = true; } });
  }

  sendResetLink() {
    this.error=''; this.info=''; this.resetDevLink='';
    const email = (this.resetEmail || this.email || '').trim();
    if (!/^[^s@]+@[^s@]+.[^s@]+$/.test(email)) { this.error='Enter a valid email address.'; return; }
    this.loading=true;
    this.auth['api'].post<any>('/api/v1/auth/forgot-password', { email }).subscribe({
      next: (r:any) => { this.loading=false; this.info=r?.message || this.lang.t('resetLinkSent'); this.resetDevLink=r?.resetLink || ''; this.resetMode=true; },
      error: (e:any) => { this.loading=false; this.error=e?.error?.message || e?.error?.error?.message || 'Could not send reset link.'; }
    });
  }

  doResetPassword() {
    this.error=''; this.info='';
    if (!this.resetToken.trim() || this.newPassword.length < 6) { this.error='Reset token and a new password (min 6 chars) are required.'; return; }
    this.loading=true;
    this.auth['api'].post<any>('/api/v1/auth/reset-password', { token: this.resetToken.trim(), newPassword: this.newPassword }).subscribe({
      next: (r:any) => { this.loading=false; this.info=r?.message || this.lang.t('passwordUpdated'); this.resetMode=false; this.forgotMode=false; this.password=''; },
      error: (e:any) => { this.loading=false; this.error=e?.error?.message || e?.error?.error?.message || 'Could not reset password.'; }
    });
  }

  submit() {
    this.error = '';
    const id = this.email.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id);
    const idNorm = id.replace(/[\s()\-]/g,'');
    const phoneOk = /^(\+251\d{9}|0[79]\d{8})$/.test(idNorm);
    if (!id || !this.password) { this.error = this.lang.t('emailOrPhoneLabel') + ' / ' + this.lang.t('passwordLabel') + ' required.'; this.ui.warn('Missing details', this.error); return; }
    if (!emailOk && !phoneOk) { this.error = 'Enter a valid email address or phone number (09..., 07..., or +251...).'; this.ui.warn('Check your details', this.error); return; }
    this.loading = true;
    this.auth.login({ email: id, password: this.password }).subscribe({
      next: () => { this.loading = false; this.ui.success(this.lang.t('welcomeBack'), 'Signed in successfully.'); this.router.navigateByUrl(this.returnUrl); },
      error: (e) => { this.loading = false; this.error = e?.error?.message || e?.error?.error?.message || 'Login failed. Please check your credentials.'; this.ui.error(this.lang.t('signIn') + ' failed', this.error); }
    });
  }

  googleSignIn() {
    if (!this.googleEnabled || !this.googleClientId) { this.ui.warn('Google sign-in', this.lang.t('setupRequired')); return; }
    this.loadGoogleScript().then(() => {
      try { google.accounts.id.initialize({ client_id: this.googleClientId, callback: (resp: any) => this.handleGoogle(resp) }); google.accounts.id.prompt(); }
      catch { this.ui.error('Google sign-in failed', 'Could not start Google sign-in.'); }
    }).catch(() => this.ui.error('Google sign-in failed', 'Could not load Google script.'));
  }

  private handleGoogle(resp: any) {
    const cred = resp?.credential; if (!cred) { this.ui.error('Google sign-in failed', 'No credential returned.'); return; }
    this.loading = true;
    this.auth.google(cred).subscribe({
      next: () => { this.loading = false; this.ui.success('Welcome', 'Signed in with Google.'); this.router.navigateByUrl('/welcome'); },
      error: (e: any) => { this.loading = false; this.ui.error('Google sign-in failed', e?.error?.message || e?.error?.error?.message || 'Could not sign in with Google.'); }
    });
  }

  private maybeRenderGoogle() {
    this.loadGoogleScript().then(() => {
      try {
        const host = document.getElementById('googleBtnHost'); if (!host) return;
        google.accounts.id.initialize({ client_id: this.googleClientId, callback: (resp: any) => this.handleGoogle(resp) });
        google.accounts.id.renderButton(host, { theme: 'outline', size: 'large', width: 320, text: 'continue_with', shape: 'pill' });
      } catch {}
    }).catch(() => {});
  }

  private loadGoogleScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as any).google?.accounts?.id) return resolve();
      const existing = document.getElementById('google-gsi') as HTMLScriptElement | null;
      if (existing) { existing.addEventListener('load', () => resolve()); existing.addEventListener('error', () => reject()); return; }
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true; s.id = 'google-gsi';
      s.onload = () => resolve(); s.onerror = () => reject(); document.head.appendChild(s);
    });
  }
}
