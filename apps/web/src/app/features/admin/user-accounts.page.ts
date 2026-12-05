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
  <div *ngIf="success" style="margin-bottom:18px;padding:10px 12px;border:1px solid #A7F3D0;background:#ECFDF5;color:#166534;border-radius:8px;font-size:13px">{{success}}</div>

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
            <th style="padding:5px 8px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">User</th>
            <th style="padding:5px 8px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Email</th>
            <th style="padding:5px 8px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Role</th>
            <th style="padding:5px 8px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Status</th>
            <th style="padding:5px 8px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Joined</th>
            <th style="padding:5px 8px;text-align:left;font-size:12px;color:#374151;font-weight:700;border:1px solid #D1D5DB">Account</th>
          </tr>
        </thead>
        <tbody>
          <ng-container *ngFor="let g of pagedGroups">
            <tr style="background:#EEF2F7;cursor:pointer" (click)="toggleGroup(g.id)">
              <td colspan="6" style="padding:4px 8px;border:1px solid #D1D5DB;font-size:12px;color:#111827;line-height:1.2">
                <span style="display:inline-block;width:16px;color:#4B5563;font-weight:700">{{isCollapsed(g.id) ? '▸' : '▾'}}</span>
                <strong>{{g.name}}</strong>
                <span style="color:#6B7280"> &nbsp;|&nbsp; Owner/Admin: {{(g.admins && g.admins.length) ? g.admins.join(', ') : '—'}} &nbsp;|&nbsp; {{g.status || 'active'}} &nbsp;|&nbsp; {{g.members?.length || 0}} members</span>
              </td>
            </tr>
            <ng-container *ngIf="!isCollapsed(g.id)">
            <tr *ngFor="let m of g.members">
              <td style="padding:3px 8px;border:1px solid #D1D5DB;font-size:12px;color:#111827;line-height:1.2">{{m.name}}</td>
              <td style="padding:3px 8px;border:1px solid #D1D5DB;font-size:12px;color:#374151;line-height:1.2">{{m.email}}</td>
              <td style="padding:3px 8px;border:1px solid #D1D5DB;font-size:12px;color:#374151;line-height:1.2">{{m.role}}</td>
              <td style="padding:3px 8px;border:1px solid #D1D5DB;font-size:12px;color:#374151;line-height:1.2">{{m.status}}</td>
              <td style="padding:3px 8px;border:1px solid #D1D5DB;font-size:12px;color:#374151;line-height:1.2">{{m.joinedAt | date:'mediumDate'}}</td>
              <td style="padding:3px 8px;border:1px solid #D1D5DB;font-size:12px;color:#374151;line-height:1.2">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <span [style.color]="m.accountStatus==='suspended' ? '#B45309' : '#166534'" style="font-weight:600">{{m.accountStatus || 'active'}}</span>
                  <ng-container *ngIf="pendingSuspendId !== m.userId; else confirmSuspend">
                    <button
                      (click)="toggleStatus(m)"
                      [disabled]="savingId===m.userId"
                      [style.background]="m.accountStatus==='suspended' ? '#ECFDF5' : '#FEF2F2'"
                      [style.color]="m.accountStatus==='suspended' ? '#166534' : '#B91C1C'"
                      [style.border]="m.accountStatus==='suspended' ? '1px solid #A7F3D0' : '1px solid #FECACA'"
                      style="padding:3px 10px;font-size:11px;line-height:1.2;border-radius:6px;cursor:pointer;font-weight:600;min-width:72px">
                      {{savingId===m.userId ? '...' : ((m.accountStatus==='suspended') ? 'Release' : 'Suspend')}}
                    </button>
                  </ng-container>
                  <ng-template #confirmSuspend>
                    <span style="font-size:11px;color:#92400E">Confirm suspend?</span>
                    <button (click)="confirmSuspendAction(m)" [disabled]="savingId===m.userId" style="padding:3px 8px;font-size:11px;line-height:1.2;border-radius:6px;cursor:pointer;font-weight:600;border:1px solid #FECACA;background:#FEF2F2;color:#B91C1C">Yes</button>
                    <button (click)="cancelSuspend()" [disabled]="savingId===m.userId" style="padding:3px 8px;font-size:11px;line-height:1.2;border-radius:6px;cursor:pointer;font-weight:600;border:1px solid #D1D5DB;background:#fff;color:#374151">No</button>
                  </ng-template>
                </div>
              </td>
            </tr>
            <tr *ngIf="!g.members?.length">
              <td colspan="6" style="padding:3px 8px;border:1px solid #D1D5DB;font-size:12px;color:#6B7280;line-height:1.2">No members in this space.</td>
            </tr>
            </ng-container>
          </ng-container>
        </tbody>
      </table>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0 0;flex-wrap:wrap" *ngIf="groups.length">
      <div class="row" style="gap:10px;flex-wrap:wrap">
        <div class="meta">Showing {{pageStart + 1}}-{{pageEnd}} of {{groups.length}} family spaces</div>
        <label class="meta" style="display:flex;align-items:center;gap:6px">Per page
          <select [(ngModel)]="pageSize" (change)="onPageSizeChange()" style="padding:5px 10px;border:1px solid #9CA3AF;border-radius:6px;background:#fff;font-size:12px;color:#111827;min-width:64px">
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
  success = '';
  page = 1;
  pageSize = 10;
  pageSizeOptions = [5, 10, 15, 20, 30];
  savingId: string | null = null;
  collapsed: Record<string, boolean> = {};
  pendingSuspendId: string | null = null;
  constructor(private api: ApiService) {}
  get totalPages() { return Math.max(1, Math.ceil(this.groups.length / this.pageSize)); }
  get pagedGroups() { const start = (this.page - 1) * this.pageSize; return this.groups.slice(start, start + this.pageSize); }
  get pageStart() { return (this.page - 1) * this.pageSize; }
  get pageEnd() { return Math.min(this.page * this.pageSize, this.groups.length); }
  prev() { if (this.page > 1) this.page--; }
  next() { if (this.page < this.totalPages) this.page++; }
  onPageSizeChange() { this.pageSize = Number(this.pageSize); this.page = 1; }
  toggleGroup(id: string) { if (!id) return; this.collapsed[id] = !this.isCollapsed(id); }
  isCollapsed(id: string) { return this.collapsed[id] === undefined ? true : !!this.collapsed[id]; }
  toggleStatus(m: any) {
    if (!m?.userId) return;
    this.error = '';
    this.success = '';
    const nextStatus = m.accountStatus === 'suspended' ? 'active' : 'suspended';
    if (nextStatus === 'suspended') {
      this.pendingSuspendId = m.userId;
      return;
    }
    this.applyStatus(m, nextStatus);
  }
  confirmSuspendAction(m: any) { this.pendingSuspendId = null; this.applyStatus(m, 'suspended'); }
  cancelSuspend() { this.pendingSuspendId = null; }
  private applyStatus(m: any, nextStatus: 'active' | 'suspended') {
    this.savingId = m.userId;
    this.api.patch<any>('/api/v1/admin/users/' + m.userId + '/status', { status: nextStatus }).subscribe({
      next: () => {
        m.accountStatus = nextStatus;
        this.savingId = null;
        this.success = nextStatus === 'suspended' ? 'Account suspended successfully.' : 'Account released successfully.';
      },
      error: (e) => {
        this.error = e?.error?.message || e?.error?.error?.message || 'Failed to update account status';
        this.savingId = null;
      }
    });
  }
  ngOnInit() { this.load(); }
  load() {
    this.error = '';
    this.success = '';
    this.pendingSuspendId = null;
    this.api.get<any[]>('/api/v1/admin/user-accounts').subscribe({
      next: (r) => { this.groups = r || []; this.page = 1; },
      error: (e) => this.error = e?.error?.message || e?.error?.error?.message || 'Admin access required'
    });
  }
}
