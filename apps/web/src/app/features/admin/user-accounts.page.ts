import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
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
      <div class="row" style="gap:8px">
        <span class="pill">{{groups.length}} spaces</span>
        <span class="meta">Page {{page}} / {{totalPages}}</span>
      </div>
    </div>

    <div class="table-wrap" *ngIf="pagedGroups.length; else noData">
      <table style="width:100%;border-collapse:collapse;border:1px solid #D1D5DB">
        <thead>
          <tr style="background:#F3F4F6">
            <th style="padding:7px 10px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">User</th>
            <th style="padding:7px 10px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Email</th>
            <th style="padding:7px 10px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Role</th>
            <th style="padding:7px 10px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Status</th>
            <th style="padding:7px 10px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Joined</th>
            <th style="padding:7px 10px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Account</th>
          </tr>
        </thead>
        <tbody>
          <ng-container *ngFor="let g of pagedGroups">
            <tr style="background:#EEF2F7">
              <td colspan="6" style="padding:10px 12px;border:1px solid #D1D5DB;font-size:13px;color:#111827">
                <strong>{{g.name}}</strong>
                <span style="color:#6B7280"> &nbsp;|&nbsp; Owner/Admin: {{(g.admins && g.admins.length) ? g.admins.join(', ') : '—'}} &nbsp;|&nbsp; {{g.status || 'active'}} &nbsp;|&nbsp; {{g.members?.length || 0}} members</span>
              </td>
            </tr>
            <tr *ngFor="let m of g.members">
              <td style="padding:5px 10px;border:1px solid #D1D5DB;font-size:12px;color:#111827">{{m.name}}</td>
              <td style="padding:5px 10px;border:1px solid #D1D5DB;font-size:12px;color:#374151">{{m.email}}</td>
              <td style="padding:5px 10px;border:1px solid #D1D5DB;font-size:12px;color:#374151">{{m.role}}</td>
              <td style="padding:5px 10px;border:1px solid #D1D5DB;font-size:12px;color:#374151">{{m.status}}</td>
              <td style="padding:5px 10px;border:1px solid #D1D5DB;font-size:12px;color:#374151">{{m.joinedAt | date:'mediumDate'}}</td>
              <td style="padding:5px 10px;border:1px solid #D1D5DB;font-size:12px;color:#374151">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <span [style.color]="m.accountStatus==='suspended' ? '#B45309' : '#166534'" style="font-weight:600">{{m.accountStatus || 'active'}}</span>
                  <button class="btn" style="padding:3px 8px;font-size:11px;line-height:1.2" (click)="toggleStatus(m)" [disabled]="savingId===m.userId">
                    {{(m.accountStatus==='suspended') ? 'Release' : 'Suspend'}}
                  </button>
                </div>
              </td>
            </tr>
            <tr *ngIf="!g.members?.length">
              <td colspan="6" style="padding:9px 12px;border:1px solid #D1D5DB;font-size:12px;color:#6B7280">No members in this space.</td>
            </tr>
          </ng-container>
        </tbody>
      </table>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0 0;flex-wrap:wrap" *ngIf="groups.length">
      <div class="row" style="gap:10px;flex-wrap:wrap">
        <div class="meta">Showing {{pageStart + 1}}-{{pageEnd}} of {{groups.length}} family spaces</div>
        <label class="meta" style="display:flex;align-items:center;gap:6px">Per page
          <select [(ngModel)]="pageSize" (ngModelChange)="onPageSizeChange()" style="padding:6px 8px;border:1px solid #D1D5DB;border-radius:8px;background:#fff;font-size:12px">
            <option *ngFor="let n of pageSizeOptions" [ngValue]="n">{{n}}</option>
          </select>
        </label>
      </div>
      <div class="row" style="gap:8px">
        <button class="btn" (click)="prev()" [disabled]="page<=1">Previous</button>
        <button class="btn" (click)="next()" [disabled]="page>=totalPages">Next</button>
      </div>
    </div>
    <ng-template #noData><div class="empty">No family spaces/users found.</div></ng-template>
  </div>
  `
})
export class UserAccountsPage implements OnInit {
  groups: any[] = [];
  error = '';
  page = 1;
  pageSize = 5;
  pageSizeOptions = [5, 10, 15, 20, 30];
  savingId: string | null = null;
  constructor(private api: ApiService) {}
  get totalPages() { return Math.max(1, Math.ceil(this.groups.length / this.pageSize)); }
  get pagedGroups() { const start = (this.page - 1) * this.pageSize; return this.groups.slice(start, start + this.pageSize); }
  get pageStart() { return (this.page - 1) * this.pageSize; }
  get pageEnd() { return Math.min(this.page * this.pageSize, this.groups.length); }
  prev() { if (this.page > 1) this.page--; }
  next() { if (this.page < this.totalPages) this.page++; }
  onPageSizeChange() { this.page = 1; }
  toggleStatus(m: any) {
    if (!m?.userId) return;
    const nextStatus = m.accountStatus === 'suspended' ? 'active' : 'suspended';
    if (nextStatus === 'suspended') {
      const ok = confirm('Suspend this account? The user will be marked as suspended.');
      if (!ok) return;
    }
    this.savingId = m.userId;
    this.api.patch<any>('/api/v1/admin/users/' + m.userId + '/status', { status: nextStatus }).subscribe({
      next: () => { m.accountStatus = nextStatus; this.savingId = null; },
      error: (e) => { this.error = e?.error?.message || e?.error?.error?.message || 'Failed to update account status'; this.savingId = null; }
    });
  }
  ngOnInit() { this.load(); }
  load() {
    this.error = '';
    this.api.get<any[]>('/api/v1/admin/user-accounts').subscribe({
      next: (r) => { this.groups = r || []; this.page = 1; },
      error: (e) => this.error = e?.error?.message || e?.error?.error?.message || 'Admin access required'
    });
  }
}
