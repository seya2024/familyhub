import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { FamilyShellComponent } from '../families/family-shell.component';
import { FAMILY_RELATIONSHIPS } from '../../core/family-lookups';

/** Advanced members, invitations, and approvals management page. */
@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, FamilyShellComponent],
  template: `
  <family-shell [family]="family" [familyId]="familyId"></family-shell>

  <div class="grid grid-4" style="margin-bottom:20px">
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">Total members</div><div class="kpi-icon" style="background:#EEF4FF;color:#1F6FEB">👥</div></div><div class="kpi-value">{{members.length}}</div><div class="meta">People in this family space</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">Pending approvals</div><div class="kpi-icon" style="background:#FFF7ED;color:#D97706">⏳</div></div><div class="kpi-value">{{pendingMembers.length}}</div><div class="meta">Waiting for admin review</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">Invitations sent</div><div class="kpi-icon" style="background:#ECFDF8;color:#0FA3A3">✉️</div></div><div class="kpi-value">{{invitations.length}}</div><div class="meta">Email/phone invitations</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">Admins</div><div class="kpi-icon" style="background:#F5F3FF;color:#7C3AED">🛡</div></div><div class="kpi-value">{{adminCount}}</div><div class="meta">Owners/admins managing space</div></div>
  </div>

  <div class="grid grid-2" style="margin-bottom:20px">
    <div class="card">
      <div class="panel-head">
        <div><h3>✉️ Invite a member</h3><div class="meta">Send a secure, private invitation to join this family space.</div></div>
        <span class="badge blue">Invitation-only</span>
      </div>
      <div class="stack">
        <div class="field"><label class="label">Email address</label><input class="input" [(ngModel)]="email" placeholder="name@example.com" type="email"></div>
        <div class="grid grid-2" style="gap:14px">
          <div class="field" style="position:relative">
            <label class="label">Relationship to family</label>
            <input class="input" [(ngModel)]="relationshipQuery" (focus)="showRel=true" (input)="showRel=true; relationship=relationshipQuery" placeholder="Search relationship (e.g. Father, Cousin)" autocomplete="off">
            <div *ngIf="showRel" style="position:absolute;z-index:30;left:0;right:0;top:100%;margin-top:6px;background:#fff;border:1px solid #DCE3EE;border-radius:14px;box-shadow:0 16px 36px rgba(31,42,55,.12);max-height:260px;overflow:auto;padding:6px">
              <div *ngFor="let r of filteredRelationships" (mousedown)="selectRelationship(r)" style="padding:10px 12px;border-radius:10px;cursor:pointer;font-size:13px" onmouseover="this.style.background='#F3F7FF'" onmouseout="this.style.background='transparent'">{{r}}</div>
              <div *ngIf="!filteredRelationships.length" class="meta" style="padding:10px 12px">No match. You can keep typing a custom relationship.</div>
            </div>
          </div>
          <div class="field"><label class="label">Invitation note (optional)</label><input class="input" [(ngModel)]="note" placeholder="Welcome to our family space"></div>
        </div>
        <div class="row" style="justify-content:space-between;align-items:center">
          <span class="meta">An expiring token will be generated for secure joining.</span>
          <button class="btn btn-primary" (click)="invite()" [disabled]="inviting">{{inviting ? '⏳ Sending...' : '✉️ Send invitation'}}</button>
        </div>
        <div class="error" *ngIf="error">{{error}}</div>
        <div *ngIf="inviteToken" style="padding:16px;background:linear-gradient(135deg,#F3F8FF,#F7FCFF);border:1px solid #D7E8FF;border-radius:14px">
          <div class="row" style="justify-content:space-between;margin-bottom:8px"><div style="font-weight:700;color:#174B8F">Invitation created</div><span class="badge green"><span class="dot"></span>Ready to share</span></div>
          <div class="meta" style="margin-bottom:8px">Share this token securely with the invitee (dev preview):</div>
          <div style="padding:12px;background:#fff;border:1px dashed #BFD6F7;border-radius:10px;font-family:ui-monospace,Consolas,monospace;font-size:12px;word-break:break-all;color:#334155">{{inviteToken}}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="panel-head">
        <div><h3>⏳ Pending approvals</h3><div class="meta">Review members who accepted an invitation and need approval.</div></div>
        <span class="badge" [class.amber]="pendingMembers.length>0" [class.green]="pendingMembers.length===0">{{pendingMembers.length}} pending</span>
      </div>
      <div *ngIf="!pendingMembers.length" class="empty">
        <div style="font-size:28px;margin-bottom:8px">✅</div>
        <strong>No pending approvals</strong>
        <div style="margin-top:6px">New join requests will appear here for review.</div>
      </div>
      <div class="list">
        <div *ngFor="let m of pendingMembers" class="list-item" style="align-items:flex-start">
          <div class="row" style="align-items:flex-start">
            <div style="position:relative;flex:0 0 auto">
              <div class="post-avatar" style="background:#FFF7ED;color:#C2410C">{{(m.user?.profile?.displayName||m.user?.email||'M').slice(0,1)}}</div>
              <span [title]="m.isOnline ? 'Online' : 'Offline'" [style.background]="m.isOnline ? '#22C55E' : '#CBD5E1'" style="position:absolute;right:-2px;bottom:-2px;width:12px;height:12px;border-radius:999px;border:2px solid #fff"></span>
            </div>
            <div>
              <div style="font-weight:700">{{m.user?.profile?.displayName || 'Invited user'}}</div>
              <div class="meta">{{m.user?.email}}</div>
              <div class="meta" style="margin-top:4px"><span [style.color]="m.isOnline ? '#16A34A' : '#94A3B8'" style="font-weight:700">●</span> {{m.isOnline ? 'Online' : 'Offline'}}</div>
              <div class="row" style="margin-top:8px"><span class="badge amber">Pending approval</span><span class="badge blue">{{m.role}}</span></div>
            </div>
          </div>
          <div class="row">
            <button class="btn btn-primary" style="padding:9px 14px" (click)="approve(m.id)">✅ Approve</button>
            <button class="btn btn-secondary" style="padding:9px 14px" (click)="reject(m.id)">✕ Reject</button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="card" style="margin-bottom:16px">
    <div class="panel-head">
      <div><h3>👨‍👩‍👧‍👦 Family members</h3><div class="meta">Manage roles, access, and membership status for this family space.</div></div>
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
        <div class="meta" style="margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{m.user?.email}}</div>
        <div class="meta" style="margin-top:6px">{{m.relationship || 'Member'}}</div>
        <div class="row" style="justify-content:center;margin-top:10px;gap:6px;flex-wrap:wrap">
          <span class="badge" [class.blue]="m.role==='admin'||m.role==='owner'" [class.green]="m.role==='member'" [class.amber]="m.role==='moderator'">{{m.role}}</span>
          <span class="badge" [class.green]="m.status==='active'" [class.amber]="m.status==='pending_approval'" [class.red]="m.status==='removed'||m.status==='rejected'">{{m.status}}</span>
        </div>
        <div class="meta" style="margin-top:8px;font-weight:700" [style.color]="m.isOnline ? '#16A34A' : '#94A3B8'">{{m.isOnline ? '● Online' : '● Offline'}}</div>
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
      <div><h3>📜 Invitation history</h3><div class="meta">Track invitations sent for this family space.</div></div>
      <span class="pill">{{invitations.length}} invitations</span>
    </div>
    <div class="table-wrap" *ngIf="invitations.length; else noInvites">
      <table>
        <thead><tr><th>Invitee</th><th>Relationship</th><th>Role</th><th>Status</th><th>Expires</th><th>Created</th></tr></thead>
        <tbody>
          <tr *ngFor="let i of invitations">
            <td><div style="font-weight:600">{{i.email || i.phone || 'Invite'}}</div><div class="meta">{{i.family?.name || ''}}</div></td>
            <td class="meta">{{i.relationship || '—'}}</td>
            <td><span class="badge blue">{{i.role}}</span></td>
            <td><span class="badge" [class.green]="i.status==='accepted'" [class.amber]="i.status==='pending'" [class.red]="i.status==='expired'||i.status==='revoked'"><span class="dot"></span>{{i.status}}</span></td>
            <td class="meta">{{i.expiresAt | date:'mediumDate'}}</td>
            <td class="meta">{{i.createdAt | date:'mediumDate'}}</td>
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
  email = ''; role = 'member'; note = ''; inviteToken = ''; error = ''; inviting = false;
  relationship = ''; relationshipQuery = ''; showRel = false;
  relationships: string[] = []; // loaded from lookup API
  private presenceTimer: any;
  get filteredRelationships() { const q = this.relationshipQuery.toLowerCase().trim(); return !q ? this.relationships : this.relationships.filter(r => r.toLowerCase().includes(q)); }
  selectRelationship(r: string) { this.relationship = r; this.relationshipQuery = r; this.showRel = false; }
  constructor(private route: ActivatedRoute, private api: ApiService) {}
  ngOnInit() { this.familyId = this.route.snapshot.paramMap.get('familyId') || ''; this.load(); this.loadLookups(); this.presenceTimer = setInterval(() => this.loadMembers(), 30000); }
  ngOnDestroy() { if (this.presenceTimer) clearInterval(this.presenceTimer); }
  get pendingMembers() { return this.members.filter((m) => m.status === 'pending_approval'); }
  get adminCount() { return this.members.filter((m) => m.role === 'owner' || m.role === 'admin').length; }
  load() {
    this.api.get(`/api/v1/families/${this.familyId}`).subscribe((r) => (this.family = r));
    this.loadMembers();
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/invitations`).subscribe({ next: (r) => (this.invitations = r as any[]), error: () => (this.invitations = []) });
  }
  loadMembers() {
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/members`).subscribe((r) => (this.members = r as any[]));
  }
  loadLookups() {
    this.api.get<any>('/api/v1/lookups/relationships').subscribe({ next: (r) => (this.relationships = r?.items || []), error: () => (this.relationships = []) });
  }
  invite() {
    this.error = ''; this.inviteToken = ''; if (!this.email.trim()) { this.error = 'Email is required.'; return; }
    this.inviting = true;
    this.api.post<any>(`/api/v1/families/${this.familyId}/invitations`, { email: this.email, role: this.role, relationship: this.relationship || this.relationshipQuery || undefined }).subscribe({
      next: (r) => { this.inviteToken = r.token; this.email = ''; this.note = ''; this.relationship=''; this.relationshipQuery=''; this.inviting = false; this.load(); },
      error: (e) => { this.error = e?.error?.message || e?.error?.error?.message || 'Failed to send invitation'; this.inviting = false; }
    });
  }
  approve(memberId: string) { this.api.post(`/api/v1/families/${this.familyId}/members/${memberId}/approve`, {}).subscribe(() => this.load()); }
  reject(memberId: string) { this.api.post(`/api/v1/families/${this.familyId}/members/${memberId}/reject`, {}).subscribe(() => this.load()); }
  remove(memberId: string) { if (!confirm('Remove this member from the family space?')) return; this.api.delete(`/api/v1/families/${this.familyId}/members/${memberId}`).subscribe(() => this.load()); }
}
