/** Invite landing page: shows family/owner info, asks user to sign in/up, then joins the family. */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { UiService } from '../../core/ui.service';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <div style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#F7F9FC">
    <div class="card" style="max-width:560px;width:100%;padding:28px;border-top:4px solid #2F80ED">
      <div style="text-align:center;margin-bottom:18px">
        <div style="width:56px;height:56px;border-radius:16px;background:#EEF4FF;color:#1F6FEB;display:grid;place-items:center;margin:0 auto 12px;font-size:24px">👨‍👩‍👧</div>
        <h2 style="margin:0 0 6px">Family Invitation</h2>
        <div class="meta">Join your family space on FamilyHub</div>
      </div>

      <div *ngIf="loading" class="empty">Loading invitation...</div>
      <div *ngIf="error" class="msg-err" style="margin-bottom:12px">{{error}}</div>

      <div *ngIf="invite && !joined" class="stack" style="gap:14px">
        <div style="background:#F8FAFC;border:1px solid #E5EAF2;border-radius:14px;padding:16px">
          <div class="meta" style="margin-bottom:4px">Family Space</div>
          <div style="font-size:20px;font-weight:800;color:#1F2A37">{{invite.familyName || 'Family Space'}}</div>
          <div class="meta" style="margin-top:8px">Owner: <strong style="color:#1F2A37">{{invite.ownerName || 'Family Owner'}}</strong></div>
          <div class="meta" style="margin-top:4px" *ngIf="invite.relationship">Relationship: {{invite.relationship}}</div>
        </div>

        <div style="background:#FFF8E7;border:1px solid #F5D68A;border-radius:12px;padding:12px 14px">
          <div style="font-weight:700;color:#8A5A00;margin-bottom:4px">Before you join</div>
          <div class="meta">For the best experience, download the FamilyHub app. Then sign up or sign in to join this family space.</div>
          <a class="btn btn-secondary btn-sm" href="https://play.google.com/store" target="_blank" rel="noopener" style="margin-top:10px;display:inline-flex">Download App (Play Store)</a>
        </div>

        <div *ngIf="!isLoggedIn()" class="stack" style="gap:8px">
          <div class="meta">You need an account to join.</div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <a class="btn btn-primary" [routerLink]="['/register']" [queryParams]="{returnUrl: '/invite/' + token}">Sign Up to Join</a>
            <a class="btn btn-secondary" [routerLink]="['/login']" [queryParams]="{returnUrl: '/invite/' + token}">I already have an account</a>
          </div>
        </div>

        <div *ngIf="isLoggedIn()" class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn-primary" (click)="join()" [disabled]="joining">{{joining ? 'Joining...' : 'Join Family Space'}}</button>
          <a class="btn btn-secondary" routerLink="/families">Cancel</a>
        </div>
      </div>

      <div *ngIf="joined" style="text-align:center;padding:10px 0">
        <div style="font-size:40px;margin-bottom:10px">🎉</div>
        <h3 style="margin:0 0 6px">Welcome to {{invite?.familyName || 'your family space'}}!</h3>
        <div class="meta" style="margin-bottom:16px">You have joined successfully.</div>
        <a class="btn btn-primary" [routerLink]="['/families', invite?.familyId]">Open Family Space</a>
      </div>
    </div>
  </div>
  `
})
export class InviteAcceptPage implements OnInit {
  token = '';
  invite: any = null;
  loading = true;
  joining = false;
  joined = false;
  error = '';
  constructor(private route: ActivatedRoute, private api: ApiService, private auth: AuthService, private ui: UiService, private router: Router) {}
  ngOnInit() {
    this.token = this.route.snapshot.paramMap.get('token') || '';
    if (!this.token) { this.error = 'Invitation link is invalid.'; this.loading = false; return; }
    this.api.get<any>(`/api/v1/invitations/${this.token}/preview`).subscribe({
      next: (r) => { this.invite = r; this.loading = false; },
      error: (e) => { this.error = e?.error?.message || 'Invitation not found or expired.'; this.loading = false; }
    });
  }
  isLoggedIn() { return this.auth.isLoggedIn; }
  join() {
    this.joining = true; this.error = '';
    this.api.post<any>(`/api/v1/invitations/${this.token}/accept`, {}).subscribe({
      next: () => { this.joining = false; this.joined = true; this.ui.success('Welcome', 'You joined the family space.'); },
      error: (e) => { this.joining = false; this.error = e?.error?.message || 'Could not join this family space.'; }
    });
  }
}
