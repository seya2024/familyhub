import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';
import { UiService } from '../../core/ui.service';
import { isValidEmail, isValidEthiopianPhone, isValidPersonName } from '../../core/validation.utils';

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
        <h1 style="font-size:28px;line-height:1.25">Create your family's private space to connect, share precious moments, and stay close to the people you love.</h1>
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
          <div class="field"><label class="label">{{lang.t('fullName')}}</label><input class="input" [(ngModel)]="displayName" (ngModelChange)="displayName = ($event || '').toUpperCase()" name="displayName" required minlength="2" placeholder="Your name"></div>
          <div class="field"><label class="label">{{lang.t('email')}}</label><input class="input" [(ngModel)]="email" name="email" type="email" required placeholder="you@example.com"></div>
          <div class="field"><label class="label">{{lang.t('phone')}}</label><input class="input" [(ngModel)]="phone" name="phone" type="tel" required placeholder="09..., 07..., or +251..."></div>
          <div class="field"><label class="label">{{lang.t('password')}}</label><input class="input" [(ngModel)]="password" name="password" [type]="showPassword ? 'text' : 'password'" required [minlength]="minPasswordLength" [placeholder]="'At least ' + minPasswordLength + ' characters'"></div>
          <div class="field"><label class="label">{{lang.t('confirmPassword2')}}</label><input class="input" [(ngModel)]="confirmPassword" name="confirmPassword" [type]="showConfirmPassword ? 'text' : 'password'" required [placeholder]="'Confirm password'"></div>
          <label *ngIf="termsRequired" style="display:flex;align-items:flex-start;gap:10px;margin-top:8px;padding:10px 12px;border:1px solid #D7DFEA;border-radius:10px;background:#F8FAFC;cursor:pointer"><input type="checkbox" [(ngModel)]="acceptedTerms" name="acceptedTerms" style="width:16px;height:16px;margin-top:2px"> <span style="font-size:13px;color:#1F2A37">I accept the <a routerLink="/policies" target="_blank" style="color:#1F6FEB;font-weight:600">Terms of Service and applicable policies</a></span></label>
          <label *ngIf="humanCheckEnabled" style="display:flex;align-items:center;gap:10px;margin-top:8px;padding:10px 12px;border:1px solid #D7DFEA;border-radius:10px;background:#F8FAFC;cursor:pointer"><input type="checkbox" [(ngModel)]="notRobot" name="notRobot" style="width:16px;height:16px"> <span style="font-size:13px;color:#1F2A37;font-weight:600">I am not a robot</span></label>
          <div *ngIf="emailConfirmationEnabled" class="meta" style="margin-top:8px;color:#475569">Email confirmation is enabled. After signup, you will need to confirm your email via link.</div>
          <button class="btn btn-primary" type="button" (click)="submit()" style="width:100%;margin-top:6px;display:inline-flex;align-items:center;justify-content:center;gap:10px" [disabled]="loading || (termsRequired && !acceptedTerms) || (humanCheckEnabled && !notRobot)"><span *ngIf="loading" style="width:16px;height:16px;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:999px;display:inline-block;animation:fh-spin .8s linear infinite"></span>{{loading ? 'Creating account...' : 'Create account'}}</button>
          <div class="error" *ngIf="error">{{error}}</div>
        </form>

        <div style="display:flex;align-items:center;gap:12px;margin:14px 0"><div style="flex:1;height:1px;background:var(--border)"></div><div class="meta">or</div><div style="flex:1;height:1px;background:var(--border)"></div></div>

        <button type="button" class="btn btn-secondary" style="width:100%;padding:13px 16px;justify-content:center;gap:12px;margin-bottom:10px;border-radius:12px;background:#fff;border:1px solid #D7DFEA;box-shadow:0 2px 8px rgba(15,23,42,.04);font-weight:600" (click)="googleSignIn()">
          <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true" style="display:block;flex:0 0 22px">
            <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
            <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
            <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
            <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
          </svg>
          <span>{{googleEnabled ? 'Sign up with Google' : 'Sign up with Google (setup required)'}}</span>
        </button>
        <div id="googleBtnHostReg" style="display:flex;justify-content:center;margin-bottom:10px"></div>
        <div class="meta" *ngIf="configLoaded && !googleEnabled" style="margin:-4px 0 12px 0;text-align:center">Google sign-in is not configured. Set <code>GOOGLE_CLIENT_ID</code> in backend env.</div>

        <div class="auth-footer">Already have an account? <a routerLink="/login">Sign in</a></div>
      </div>
    </section>
  </div>`
})
export class RegisterPage {
  email=''; password=''; displayName=''; phone=''; loading=false; error=''; showPassword=false; showConfirmPassword=false; confirmPassword=''; acceptedTerms=false;
  // System-config driven flags (loaded from public config).
  humanCheckEnabled=false;
  emailConfirmationEnabled=false;
  termsRequired=true;
  configLoaded=false;
  googleEnabled=false; googleClientId='';
  notRobot=false;
  minPasswordLength=10;
  returnUrl='/welcome';
  constructor(private auth: AuthService, private router: Router, private route: ActivatedRoute, private ui: UiService, private api: ApiService, public lang: LanguageService) { this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/welcome'; this.loadConfig(); }

  private loadConfig() {
    // Read public system config so signup UI matches admin settings.
    this.api.get<any[]>('/api/v1/system-config/public').subscribe({
      next: (rows) => {
        const list = Array.isArray(rows) ? rows : [];
        const get = (k:string) => list.find((x:any)=>x.key===k)?.value;
        this.humanCheckEnabled = !!get('auth.human_verification_enabled');
        this.emailConfirmationEnabled = !!get('registration.require_email_verification');
        const tr = get('registration.terms_acceptance_required');
        this.termsRequired = (tr === undefined || tr === null) ? true : !!tr;
        this.configLoaded = true;
      },
      error: () => { this.configLoaded = true; } // fail open for UI; backend still enforces
    });
    this.auth.googleConfig().subscribe({ next: (r:any) => { this.googleEnabled = !!r?.enabled; this.googleClientId = r?.clientId || ''; }, error: () => {} });
  }

  googleSignIn() {
    if (!this.googleEnabled || !this.googleClientId) { this.ui.warn('Google sign-in not configured', 'Set GOOGLE_CLIENT_ID in backend environment to enable Google sign-in.'); return; }
    this.loadGoogleScript().then(() => {
      try { (window as any).google.accounts.id.initialize({ client_id: this.googleClientId, callback: (resp: any) => this.handleGoogle(resp) }); (window as any).google.accounts.id.prompt(); }
      catch { this.ui.error('Google sign-in failed', 'Could not start Google sign-in.'); }
    }).catch(() => this.ui.error('Google sign-in failed', 'Could not load Google script.'));
  }
  private handleGoogle(resp: any) {
    const cred = resp?.credential; if (!cred) { this.ui.error('Google sign-in failed', 'No credential returned.'); return; }
    this.loading = true;
    this.auth.google(cred).subscribe({
      next: () => { this.loading = false; this.ui.success('Welcome', 'Signed in with Google.'); this.router.navigateByUrl(this.returnUrl); },
      error: (e: any) => { this.loading = false; this.ui.error('Google sign-in failed', e?.error?.message || e?.error?.error?.message || 'Could not sign in with Google.'); }
    });
  }
  private loadGoogleScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as any).google?.accounts?.id) return resolve();
      const existing = document.getElementById('google-gsi') as HTMLScriptElement | null;
      if (existing) { existing.addEventListener('load', () => resolve()); existing.addEventListener('error', () => reject()); return; }
      const script = document.createElement('script'); script.src = 'https://accounts.google.com/gsi/client'; script.async = true; script.defer = true; script.id = 'google-gsi';
      script.onload = () => resolve(); script.onerror = () => reject(); document.head.appendChild(script);
    });
  }

  submit() {
    this.error = '';
    const name = this.displayName.trim();
    const email = this.email.trim();
    const phone = this.phone.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const phoneNorm = phone.replace(/[\s()-]/g,'');
    const phoneOk = /^(\+251\d{9}|0[79]\d{8})$/.test(phoneNorm);
    const nameOk = /^[\p{L} ]+$/u.test(name);
    if (name.length < 2) { this.error = 'Please enter your full name (at least 2 characters).'; this.ui.warn('Check your details', this.error); return; }
    if (!nameOk) { this.error = 'Name can contain letters and spaces only (no numbers or special characters).'; this.ui.warn('Check your details', this.error); return; }
    if (!emailOk) { this.error = 'Please enter a valid email address.'; this.ui.warn('Check your details', this.error); return; }
    if (!phone) { this.error = 'Phone number is required.'; this.ui.warn('Check your details', this.error); return; }
    if (!phoneOk) { this.error = 'Phone must be 09..., 07..., or +251... format.'; this.ui.warn('Check your details', this.error); return; }
    if (this.password.length < 6) { this.error = 'Password must be at least 6 characters.'; this.ui.warn('Password too short', this.error); return; }
    if (this.confirmPassword !== this.password) { this.error = 'Passwords do not match.'; this.ui.warn('Check your details', this.error); return; }
    if (this.humanCheckEnabled && !this.notRobot) { this.error = 'Please confirm you are not a robot.'; this.ui.warn('Verification required', this.error); return; }
    if (this.termsRequired && !this.acceptedTerms) { this.error = 'You must accept the Terms of Service and applicable policies to create an account.'; this.ui.warn('Terms required', this.error); return; }
    this.loading = true;
    this.auth.register({ email, password: this.password, displayName: name, phone, notRobot: this.notRobot, acceptedTerms: this.acceptedTerms }).subscribe({
      next: (res:any) => {
        this.loading = false;
        if (res?.requiresEmailConfirmation) {
          this.ui.success('Confirm your email', res?.message || 'Please confirm your email using the link we sent.');
          this.router.navigate(['/login'], { queryParams: { confirmEmail: '1', ...(this.returnUrl !== '/welcome' ? { returnUrl: this.returnUrl } : {}) } });
          return;
        }
        this.ui.success('Account created', 'Welcome to FamilyHub.');
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (e) => { this.loading = false; this.error = e?.error?.message || e?.error?.error?.message || 'Registration failed. Please try again.'; this.ui.error('Could not create account', this.error); }
    });
  }
}
