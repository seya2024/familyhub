import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { UiService } from '../../core/ui.service';
import { FamilyShellComponent } from '../families/family-shell.component';
import { DateTextComponent } from '../../shared/calendar/date-text.component';

/** Members, invitations, and approvals management page. */
@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, FamilyShellComponent, DateTextComponent],
  template: `
  <family-shell [family]="family" [familyId]="familyId"></family-shell>
  <div class="card" *ngIf="pageLoading" style="margin-bottom:16px;display:flex;align-items:center;gap:12px">
    <span style="width:10px;height:10px;border-radius:999px;background:#1F6FEB;display:inline-block"></span>
    <div><div style="font-weight:700;color:#1F2A37">Loading family space..</div><div class="meta">Please wait while we fetch members and invitations.</div></div>
  </div>

  <div class="grid grid-4" style="margin-bottom:20px">
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">Total members</div><div class="kpi-icon" style="background:#EEF4FF;color:#1F6FEB">??</div></div><div class="kpi-value">{{members.length}}</div><div class="meta">People in this family space</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">Pending approvals</div><div class="kpi-icon" style="background:#FFF7ED;color:#D97706">?</div></div><div class="kpi-value">{{pendingMembers.length}}</div><div class="meta">Waiting for admin review</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">Invitations sent</div><div class="kpi-icon" style="background:#ECFDF8;color:#0FA3A3">??</div></div><div class="kpi-value">{{invitations.length}}</div><div class="meta">SMS/Email invitations</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">Admins</div><div class="kpi-icon" style="background:#F5F3FF;color:#7C3AED">??</div></div><div class="kpi-value">{{adminCount}}</div><div class="meta">Owners/admins managing space</div></div>
  </div>

  <div class="grid grid-2" style="margin-bottom:20px;overflow:visible;position:relative;z-index:999">
    <div class="card" style="overflow:visible;position:relative;z-index:1000">
      <div class="panel-head">
        <div><h3>Invite a member</h3><div class="meta">Send a secure, private invitation by SMS or Email.</div></div>
        <span class="badge blue">Invitation-only</span>
      </div>
      <div class="stack">
        <div class="field" style="position:relative;z-index:3000">
          <label class="label">Relationship type</label>
          <div class="input" (click)="showRel=!showRel" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;background:#fff">
            <span [style.color]="relationship ? '#1F2A37' : '#8A94A3'">{{relationship || 'Select relationship (optional)'}}</span>
            <span style="font-size:12px;color:#6B7280">▼</span>
          </div>
          <div *ngIf="showRel" style="position:absolute;z-index:4000;left:0;right:0;top:100%;margin-top:6px;background:#fff;border:1px solid #DCE3EE;border-radius:14px;box-shadow:0 16px 36px rgba(31,42,55,.16);max-height:260px;overflow:auto;padding:6px">
            <div (mousedown)="relationship=''; showRel=false" style="padding:10px 12px;border-radius:10px;cursor:pointer;font-size:13px;color:#6B7280">Select relationship (optional)</div>
            <div *ngFor="let r of relationships" (mousedown)="relationship=r; showRel=false" style="padding:10px 12px;border-radius:10px;cursor:pointer;font-size:13px" onmouseover="this.style.background='#F3F7FF'" onmouseout="this.style.background='transparent'">{{r}}</div>
            <div *ngIf="!relationships.length" class="meta" style="padding:10px 12px">No relationship types found.</div>
          </div>
          <div class="meta" style="margin-top:6px" *ngIf="!relationships.length">Relationship list is loading from settings...</div>
        </div>

        <div class="grid grid-2" style="gap:14px">
          <div class="field">
            <label class="label">Invitation by</label>
            <select class="input" [(ngModel)]="inviteChannel">
              <option value="email">Email</option>
              <option value="phone">SMS (Phone number)</option>
            </select>
          </div>
          <div class="field">
            <label class="label">{{inviteChannel === 'phone' ? 'Phone number (SMS)' : 'Email address'}}</label>
            <input class="input" *ngIf="inviteChannel==='email'" [(ngModel)]="email" placeholder="name@example.com" type="email">
            <input class="input" *ngIf="inviteChannel==='phone'" [(ngModel)]="phone" placeholder="09..., 07..., or +251..." type="tel">
          </div>
        </div>

        <div class="field"><label class="label">Invitation note (optional)</label><input class="input" [(ngModel)]="note" placeholder="Welcome to our family space"></div>

        <div class="row" style="justify-content:space-between;align-items:center">
          <span class="meta">An expiring token will be generated for secure joining.</span>
          <button class="btn btn-primary" (click)="invite()" [disabled]="inviting">{{inviting ? 'Sending...' : 'Send invitation'}}</button>
        </div>
        <div class="error" *ngIf="error">{{error}}</div>
        <div *ngIf="inviteToken" style="padding:16px;background:linear-gradient(135deg,#F3F8FF,#F7FCFF);border:1px solid #D7E8FF;border-radius:14px">
          <div class="row" style="justify-content:space-between;margin-bottom:8px"><div style="font-weight:700;color:#174B8F">Invitation created</div><span class="badge green"><span class="dot"></span>Ready to share</span></div>
          <div class="meta" style="margin-bottom:8px">Share this token securely with the invitee (dev preview):</div>
          <div style="padding:12px;background:#fff;border:1px dashed #BFD6F7;border-radius:10px;font-family:ui-monospace,Consolas,monospace;font-size:12px;word-break:break-all;color:#334155">{{inviteToken}}</div>
          <div class="row" style="margin-top:10px"><button class="btn btn-secondary btn-sm" (click)="copyToken()">Copy token</button></div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="panel-head">
        <div><h3>Pending approvals</h3><div class="meta">Review members who accepted an invitation and need approval.</div></div>
        <span class="badge" [class.amber]="pendingMembers.length>0" [class.green]="pendingMembers.length===0">{{pendingMembers.length}} pending</span>
      </div>
      <div *ngIf="!pendingMembers.length" class="empty"><strong>No pending approvals</strong><div style="margin-top:6px">New join requests will appear here for review.</div></div>
      <div class="list">
        <div *ngFor="let m of pendingMembers" class="list-item" style="align-items:flex-start">
          <div class="row" style="align-items:flex-start">
            <div style="position:relative;flex:0 0 auto">
              <div class="post-avatar" style="background:#FFF7ED;color:#C2410C">{{(m.user?.profile?.displayName||m.user?.email||'M').slice(0,1)}}</div>
              <span [title]="m.isOnline ? 'Online' : 'Offline'" [style.background]="m.isOnline ? '#22C55E' : '#CBD5E1'" style="position:absolute;right:-2px;bottom:-2px;width:12px;height:12px;border-radius:999px;border:2px solid #fff"></span>
            </div>
            <div>
              <div style="font-weight:700">{{m.user?.profile?.displayName || 'Invited user'}}</div>
              <div class="meta">{{m.user?.email || m.user?.phone}}</div>
              <div class="row" style="margin-top:8px"><span class="badge amber">Pending approval</span><span class="badge blue">{{m.role}}</span></div>
            </div>
          </div>
          <div class="row">
            <button class="btn btn-primary" style="padding:9px 14px" (click)="approve(m.id)">Approve</button>
            <button class="btn btn-secondary" style="padding:9px 14px" (click)="reject(m.id)">Reject</button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="card" style="margin-bottom:16px;position:relative;z-index:0">
    <div class="panel-head">
      <div><h3>Family members</h3><div class="meta">Manage roles, access, and membership status for this family space.</div></div>
      <div class="row"><span class="pill">{{members.length}} total</span></div>
    </div>
    <div *ngIf="members.length; else noMembers" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px">
      <div *ngFor="let m of members" class="card card-hover" style="padding:22px 18px;text-align:center;background:#fff;border:1px solid #DCE8F7;box-shadow:0 6px 18px rgba(31,42,55,.05);border-radius:18px">
        <div style="position:relative;width:86px;height:86px;margin:0 auto 10px">
          <div style="width:86px;height:86px;border-radius:999px;overflow:hidden;background:linear-gradient(135deg,#DCEBFF,#EEF5FF);display:grid;place-items:center;color:#1F6FEB;font-size:28px;font-weight:800;border:3px solid #EAF2FF;box-shadow:0 0 0 4px #fff, 0 8px 20px rgba(31,42,55,.10)">
            <img *ngIf="m.user?.profile?.avatarUrl" [src]="m.user?.profile?.avatarUrl" alt="" style="width:100%;height:100%;object-fit:cover;display:block">
            <span *ngIf="!m.user?.profile?.avatarUrl">{{(m.user?.profile?.displayName||m.user?.email||'M').slice(0,1)}}</span>
          </div>
          <span [title]="m.isOnline ? 'Online' : 'Offline'" [style.background]="m.isOnline ? '#22C55E' : '#CBD5E1'" style="position:absolute;right:4px;bottom:6px;width:14px;height:14px;border-radius:999px;border:2px solid #fff"></span>
        </div>
        <div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{m.user?.profile?.displayName || 'Family member'}}</div>
        <div class="meta" style="margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{m.user?.email || m.user?.phone}}</div>
        <div class="meta" style="margin-top:6px">{{m.relationship || 'Member'}}</div>
        <div class="row" style="justify-content:center;margin-top:10px;gap:6px;flex-wrap:wrap">
          <span class="badge" [class.blue]="m.role==='admin'||m.role==='owner'" [class.green]="m.role==='member'" [class.amber]="m.role==='moderator'">{{m.role}}</span>
          <span class="badge" [class.green]="m.status==='active'" [class.amber]="m.status==='pending_approval'" [class.red]="m.status==='removed'||m.status==='rejected'">{{m.status}}</span>
        </div>
        <div class="meta" style="margin-top:8px;font-weight:700" [style.color]="m.isOnline ? '#16A34A' : '#94A3B8'">{{m.isOnline ? 'Online' : 'Offline'}}</div>
        <div class="row" style="justify-content:center;margin-top:10px" *ngIf="m.status==='pending_approval' || (m.status==='active' && m.role!=='owner')">
          <button class="btn btn-secondary btn-sm" *ngIf="m.status==='pending_approval'" (click)="approve(m.id)">Approve</button>
          <button class="btn btn-ghost btn-sm" *ngIf="m.status==='active' && m.role!=='owner'" style="color:#DC2626" (click)="remove(m.id)">Remove</button>
        </div>
      </div>
    </div>
    <ng-template #noMembers><div class="empty">No members found yet.</div></ng-template>
  </div>

  <div class="card">
    <div class="panel-head">
      <div><h3>Invitation history</h3><div class="meta">Track invitations sent for this family space.</div></div>
      <span class="pill">{{invitations.length}} invitations</span>
    </div>
    <div class="table-wrap" *ngIf="invitations.length; else noInvites">
      <table>
        <thead><tr><th>Invitee</th><th>Relationship</th><th>Status</th><th>Expires</th><th>Created</th><th>Actions</th></tr></thead>
        <tbody>
          <tr *ngFor="let i of invitations">
            <td>
              <div style="font-weight:600">{{i.targetEmail || i.targetPhone || i.email || i.phone || 'Invite'}}</div>
              <div class="meta">{{i.targetEmail ? 'Email' : (i.targetPhone ? 'SMS' : '')}}</div>
            </td>
            <td class="meta">{{i.relationship || '-'}}</td>
            <td><span class="badge" [class.green]="i.status==='accepted'" [class.amber]="i.status==='pending'" [class.red]="i.status==='expired'||i.status==='revoked'"><span class="dot"></span>{{i.status}}</span></td>
            <td class="meta">{{i.expiresAt | date:'mediumDate'}}</td>
            <td class="meta">{{i.createdAt | date:'mediumDate'}}</td>
            <td>
              <div class="row" style="gap:6px;flex-wrap:wrap">
                <button class="btn btn-ghost btn-sm" *ngIf="i.status==='pending'" (click)="resend(i.id)">Resend</button>
                <button class="btn btn-ghost btn-sm" *ngIf="i.status==='pending'" style="color:#DC2626" (click)="cancelInvite(i.id)">Cancel</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <ng-template #noInvites><div class="empty">No invitations sent yet. Create an invitation to onboard family members securely.</div></ng-template>
  </div>
  `
})
export class MembersPage implements OnInit {
  familyId = ''; family: any; members: any[] = []; invitations: any[] = [];
  inviteChannel: 'email' | 'phone' = 'email';
  email = ''; phone = ''; role = 'member'; note = ''; inviteToken = ''; error = ''; inviting = false;
  relationship = '';
  showRel = false;
  relationships: string[] = []; // loaded from lookup API
  pageLoading = true; // shows "Loading family space.." while opening
  private presenceTimer: any;
  ageFrom(dob: any): string {
    if (!dob) return '-';
    const d = new Date(dob); if (isNaN(d.getTime())) return '-';
    const now = new Date(); let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth(); if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age >= 0 ? String(age) : '-';
  }
  constructor(private route: ActivatedRoute, private api: ApiService, private ui: UiService) {}
  ngOnInit() { this.familyId = this.route.snapshot.paramMap.get('familyId') || ''; this.load(); this.loadLookups(); this.presenceTimer = setInterval(() => this.loadMembers(), 30000); }
  ngOnDestroy() { if (this.presenceTimer) clearInterval(this.presenceTimer); }
  get pendingMembers() { return this.members.filter((m) => m.status === 'pending_approval'); }
  get adminCount() { return this.members.filter((m) => m.role === 'owner' || m.role === 'admin').length; }
  load() {
    this.pageLoading = true;
    this.api.get(`/api/v1/families/${this.familyId}`).subscribe({ next: (r) => (this.family = r), error: () => (this.pageLoading = false) });
    this.loadMembers();
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/invitations`).subscribe({ next: (r) => (this.invitations = r as any[]), error: () => (this.invitations = []) });
  }
  loadMembers() { this.api.get<any[]>(`/api/v1/families/${this.familyId}/members`).subscribe({ next: (r) => { this.pageLoading = false; this.members = r as any[]; }, error: () => { this.pageLoading = false; this.members = []; } }); }
  loadLookups() {
    this.api.get<any>('/api/v1/lookups/relationships').subscribe({ next: (r) => (this.relationships = r?.items || []), error: () => (this.relationships = []) });
  }
  invite() {
    this.error = ''; this.inviteToken = '';
    const email = this.email.trim();
    const phone = this.phone.trim();
    if (this.inviteChannel === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { this.error = 'Please enter a valid email address.'; this.ui.warn('Check invitation', this.error); return; }
    } else {
      const norm = phone.replace(/[\s()-]/g,'');
      if (!/^(\+251\d{9}|0[79]\d{8})$/.test(norm)) { this.error = 'Phone must be 09..., 07..., or +251... format.'; this.ui.warn('Check invitation', this.error); return; }
    }
    this.inviting = true;
    const payload: any = { role: this.role, relationship: this.relationship || undefined };
    if (this.inviteChannel === 'email') payload.email = email; else payload.phone = phone;
    this.api.post<any>(`/api/v1/families/${this.familyId}/invitations`, payload).subscribe({
      next: (r) => { this.inviteToken = r.token; this.email = ''; this.phone = ''; this.note = ''; this.relationship=''; this.inviting = false; this.ui.success('Invitation created', 'Share the token securely with the invitee.'); this.load(); },
      error: (e) => { this.error = e?.error?.message || e?.error?.error?.message || 'Failed to send invitation'; this.inviting = false; this.ui.error('Invitation failed', this.error); }
    });
  }
  copyToken() { if (!this.inviteToken) return; navigator.clipboard?.writeText(this.inviteToken).then(() => this.ui.success('Copied', 'Invitation token copied.')).catch(() => this.ui.warn('Copy failed', 'Copy the token manually.')); }
  approve(memberId: string) { this.api.post(`/api/v1/families/${this.familyId}/members/${memberId}/approve`, {}).subscribe({ next: () => { this.ui.success('Approved', 'Member approved.'); this.load(); }, error: (e) => this.ui.error('Action failed', e?.error?.message || 'Could not approve member.') }); }
  reject(memberId: string) { this.api.post(`/api/v1/families/${this.familyId}/members/${memberId}/reject`, {}).subscribe({ next: () => { this.ui.info('Rejected', 'Request rejected.'); this.load(); }, error: (e) => this.ui.error('Action failed', e?.error?.message || 'Could not reject member.') }); }
  async remove(memberId: string) { const ok = await this.ui.confirm('Remove member', 'Remove this member from the family space?', 'Remove', 'Cancel', 'danger'); if (!ok) return; this.api.delete(`/api/v1/families/${this.familyId}/members/${memberId}`).subscribe({ next: () => { this.ui.success('Removed', 'Member removed.'); this.load(); }, error: (e) => this.ui.error('Action failed', e?.error?.message || 'Could not remove member.') }); }
  async cancelInvite(invitationId: string) { const ok = await this.ui.confirm('Cancel invitation', 'Cancel this pending invitation?', 'Cancel invitation', 'Keep', 'danger'); if (!ok) return; this.api.post(`/api/v1/families/${this.familyId}/invitations/${invitationId}/cancel`, {}).subscribe({ next: () => { this.ui.success('Cancelled', 'Invitation cancelled.'); this.load(); }, error: (e) => this.ui.error('Action failed', e?.error?.message || 'Could not cancel invitation.') }); }
  resend(invitationId: string) { this.api.post<any>(`/api/v1/families/${this.familyId}/invitations/${invitationId}/resend`, {}).subscribe({ next: (r) => { this.inviteToken = r?.token || ''; this.ui.success('Invitation resent', 'A new token was generated.'); this.load(); }, error: (e) => this.ui.error('Action failed', e?.error?.message || 'Could not resend invitation.') }); }
}

