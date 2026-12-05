import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { UiService } from '../../core/ui.service';

declare const google: any;

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="auth-wrap">
    <section class="auth-hero" style="background-image:linear-gradient(180deg, rgba(24,59,115,.72), rgba(24,59,115,.78)), url('/family.png');background-size:cover;background-position:center;">
      <div>
        <div class="brand" style="margin-bottom:40px"><div class="brand-mark" style="background:rgba(255,255,255,.18);box-shadow:none">FH</div><div><div class="brand-name" style="color:#fff">FamilyHub</div><div class="brand-sub" style="color:rgba(255,255,255,.75)">Private family community</div></div></div>
        <div class="pill" style="background:rgba(255,255,255,.14);color:#fff">Platform Administration</div>
        <h1 style="font-size:38px">Set up your admin access.</h1>
        <p>Create an administrator account to manage the FamilyHub platform. Families use the mobile app.</p>
      </div>
      <div>
        <div class="auth-feature"><div class="auth-feature-icon">👨‍👩‍👧‍👦</div><div><strong>Made for every generation</strong><div style="color:rgba(255,255,255,.72);font-size:13px;margin-top:4px">Simple, warm, and easy to navigate.</div></div></div>
        <div class="auth-feature"><div class="auth-feature-icon">🛡️</div><div><strong>Private & secure</strong><div style="color:rgba(255,255,255,.72);font-size:13px;margin-top:4px">Invitation-only spaces with role-based access.</div></div></div>
      </div>
    </section>

    <section class="auth-panel">
      <div class="auth-card">
        <div class="pill" style="margin-bottom:12px">Get started</div>
        <h2 style="font-size:26px">Create family private space</h2>
        <p class="sub">Join FamilyHub and start managing your private family platform.</p>

        <form (ngSubmit)="submit()" class="stack">
          <div class="field"><label class="label">Full name</label><input class="input" [(ngModel)]="displayName" (ngModelChange)="displayName = ($event || '').toUpperCase()" name="displayName" required minlength="2" placeholder="Your name"></div>
          <div class="field"><label class="label">Email address</label><input class="input" [(ngModel)]="email" name="email" type="email" required placeholder="you@example.com"></div>
          <div class="field"><label class="label">Phone number</label><input class="input" [(ngModel)]="phone" name="phone" type="tel" placeholder="e.g. +251 91 234 5678"></div>
          <div class="field"><label class="label">Password</label><input class="input" [(ngModel)]="password" name="password" type="password" required minlength="10" placeholder="At least 10 characters"><div class="help">Use a strong password with at least 10 characters.</div></div>
          <button class="btn btn-primary" style="width:100%;margin-top:6px;display:inline-flex;align-items:center;justify-content:center;gap:10px" [disabled]="loading"><span *ngIf="loading" style="width:16px;height:16px;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:999px;display:inline-block;animation:fh-spin .8s linear infinite"></span>{{loading ? 'Creating account...' : 'Create account'}}</button>
          <div class="error" *ngIf="error">{{error}}</div>
        </form>

        <div style="display:flex;align-items:center;gap:12px;margin:14px 0"><div style="flex:1;height:1px;background:var(--border)"></div><div class="meta">or</div><div style="flex:1;height:1px;background:var(--border)"></div></div>

        <button type="button" class="btn btn-secondary" style="width:100%;padding:12px 16px;justify-content:center;gap:10px;margin-bottom:10px" (click)="googleSignUp()">
          <span style="width:18px;height:18px;display:inline-grid;place-items:center;font-weight:800;color:#4285F4">G</span>
          <span>{{googleEnabled ? 'Sign up with Google' : 'Sign up with Google (setup required)'}}</span>
        </button>
        <div id="googleBtnHostReg" style="display:flex;justify-content:center;margin-bottom:10px"></div>
        <div class="meta" *ngIf="googleChecked && !googleEnabled" style="margin:-4px 0 12px 0;text-align:center">Google sign-in is not configured. Set <code>GOOGLE_CLIENT_ID</code> in backend env.</div>

        <div class="auth-footer">Already have an account? <a routerLink="/login">Sign in</a></div>
      </div>
    </section>
  </div>`
})
export class RegisterPage implements OnInit {
  email=''; password=''; displayName=''; phone=''; loading=false; error='';
  googleEnabled=false; googleChecked=false; googleClientId='';
  constructor(private auth: AuthService, private router: Router, private ui: UiService) {}
  ngOnInit() { this.auth.googleConfig().subscribe({ next: (r:any) => { this.googleEnabled = !!r?.enabled; this.googleClientId = r?.clientId || ''; this.googleChecked = true; if (this.googleEnabled) this.maybeRenderGoogle(); }, error: () => { this.googleChecked = true; } }); }
  submit() {
    this.error = '';
    const name = this.displayName.trim();
    const email = this.email.trim();
    const phone = this.phone.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const phoneOk = !phone || /^[+]?[-\d\s()]{7,20}$/.test(phone);
    const nameOk = /^[\p{L} ]+$/u.test(name);
    if (name.length < 2) { this.error = 'Please enter your full name (at least 2 characters).'; this.ui.warn('Check your details', this.error); return; }
    if (!nameOk) { this.error = 'Name can contain letters and spaces only (no numbers or special characters).'; this.ui.warn('Check your details', this.error); return; }
    if (!emailOk) { this.error = 'Please enter a valid email address.'; this.ui.warn('Check your details', this.error); return; }
    if (!phoneOk) { this.error = 'Please enter a valid phone number.'; this.ui.warn('Check your details', this.error); return; }
    if (this.password.length < 10) { this.error = 'Password must be at least 10 characters.'; this.ui.warn('Password too short', this.error); return; }
    this.loading = true;
    this.auth.register({ email, password: this.password, displayName: name, phone }).subscribe({
      next: () => { this.loading = false; this.ui.success('Account created', 'Welcome to FamilyHub.'); this.router.navigateByUrl('/welcome'); },
      error: (e) => { this.loading = false; this.error = e?.error?.message || e?.error?.error?.message || 'Registration failed. Please try again.'; this.ui.error('Could not create account', this.error); }
    });
  }
  googleSignUp() {
    if (!this.googleEnabled || !this.googleClientId) { this.ui.warn('Google sign-in not configured', 'Set GOOGLE_CLIENT_ID in backend environment to enable Google sign up.'); return; }
    this.loadGoogleScript().then(() => { try { google.accounts.id.initialize({ client_id: this.googleClientId, callback: (resp: any) => this.handleGoogle(resp) }); google.accounts.id.prompt(); } catch { this.ui.error('Google sign-up failed', 'Could not start Google sign-in.'); } }).catch(() => this.ui.error('Google sign-up failed', 'Could not load Google script.'));
  }
  private handleGoogle(resp: any) {
    const cred = resp?.credential; if (!cred) { this.ui.error('Google sign-up failed', 'No credential returned.'); return; }
    this.loading = true;
    this.auth.google(cred).subscribe({
      next: () => { this.loading = false; this.ui.success('Welcome', 'Signed in with Google.'); this.router.navigateByUrl('/welcome'); },
      error: (e: any) => { this.loading = false; this.ui.error('Google sign-up failed', e?.error?.message || e?.error?.error?.message || 'Could not sign in with Google.'); }
    });
  }
  private maybeRenderGoogle() {
    this.loadGoogleScript().then(() => { try { const host = document.getElementById('googleBtnHostReg'); if (!host) return; google.accounts.id.initialize({ client_id: this.googleClientId, callback: (resp: any) => this.handleGoogle(resp) }); google.accounts.id.renderButton(host, { theme: 'outline', size: 'large', width: 320, text: 'signup_with', shape: 'pill' }); } catch {} }).catch(() => {});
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
