import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/api.service';

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="page-header">
    <div>
      <h2>User Accounts</h2>
      <p>User accounts grouped by family space owner/admin.</p>
    </div>
    <button class="btn btn-primary" (click)="load()">Refresh</button>
  </div>

  <div class="error" *ngIf="error" style="margin-bottom:18px">{{error}}</div>

  <div class="card">
    <div class="panel-head">
      <div>
        <h3 style="margin:0">Family spaces & accounts</h3>
        <div class="meta">Grouped by family space</div>
      </div>
      <span class="pill">{{groups.length}} spaces</span>
    </div>

    <div class="table-wrap" *ngIf="groups.length; else noData">
      <table style="width:100%;border-collapse:collapse;border:1px solid #D1D5DB">
        <thead>
          <tr style="background:#F3F4F6">
            <th style="padding:10px 12px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">User</th>
            <th style="padding:10px 12px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Email</th>
            <th style="padding:10px 12px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Role</th>
            <th style="padding:10px 12px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Status</th>
            <th style="padding:10px 12px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Joined</th>
          </tr>
        </thead>
        <tbody>
          <ng-container *ngFor="let g of groups">
            <tr style="background:#EEF2F7">
              <td colspan="5" style="padding:10px 12px;border:1px solid #D1D5DB;font-size:13px;color:#111827">
                <strong>{{g.name}}</strong>
                <span style="color:#6B7280"> &nbsp;|&nbsp; Owner/Admin: {{(g.admins && g.admins.length) ? g.admins.join(', ') : '—'}} &nbsp;|&nbsp; {{g.status || 'active'}} &nbsp;|&nbsp; {{g.members?.length || 0}} members</span>
              </td>
            </tr>
            <tr *ngFor="let m of g.members">
              <td style="padding:9px 12px;border:1px solid #D1D5DB;font-size:13px;color:#111827">{{m.name}}</td>
              <td style="padding:9px 12px;border:1px solid #D1D5DB;font-size:12px;color:#374151">{{m.email}}</td>
              <td style="padding:9px 12px;border:1px solid #D1D5DB;font-size:12px;color:#374151">{{m.role}}</td>
              <td style="padding:9px 12px;border:1px solid #D1D5DB;font-size:12px;color:#374151">{{m.status}}</td>
              <td style="padding:9px 12px;border:1px solid #D1D5DB;font-size:12px;color:#374151">{{m.joinedAt | date:'mediumDate'}}</td>
            </tr>
            <tr *ngIf="!g.members?.length">
              <td colspan="5" style="padding:9px 12px;border:1px solid #D1D5DB;font-size:12px;color:#6B7280">No members in this space.</td>
            </tr>
          </ng-container>
        </tbody>
      </table>
    </div>
    <ng-template #noData><div class="empty">No family spaces/users found.</div></ng-template>
  </div>
  `
})
export class UserAccountsPage implements OnInit {
  groups: any[] = [];
  error = '';
  constructor(private api: ApiService) {}
  ngOnInit() { this.load(); }
  load() {
    this.error = '';
    this.api.get<any[]>('/api/v1/admin/user-accounts').subscribe({
      next: (r) => this.groups = r || [],
      error: (e) => this.error = e?.error?.message || e?.error?.error?.message || 'Admin access required'
    });
  }
}
