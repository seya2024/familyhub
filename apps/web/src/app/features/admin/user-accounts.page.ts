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
      <p>All user accounts in one table, grouped by family space owner.</p>
    </div>
    <button class="btn btn-primary" (click)="load()">Refresh</button>
  </div>

  <div class="error" *ngIf="error" style="margin-bottom:18px">{{error}}</div>

  <div class="card">
    <div class="panel-head">
      <div>
        <h3 style="margin:0">Accounts by family space</h3>
        <div class="meta">Grouped by family space and owner/admin</div>
      </div>
      <span class="pill">{{groups.length}} spaces</span>
    </div>

    <div class="table-wrap" *ngIf="groups.length; else noData">
      <table>
        <thead>
          <tr>
            <th>Family space</th>
            <th>Space owner/admin</th>
            <th>User</th>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Joined</th>
          </tr>
        </thead>
        <tbody>
          <ng-container *ngFor="let g of groups">
            <tr style="background:#F7FAFF;border-top:2px solid #DCE8F7">
              <td colspan="7" style="padding:10px 12px">
                <div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap">
                  <div>
                    <span style="font-weight:700;color:#183B73">{{g.name}}</span>
                    <span class="meta" style="margin-left:8px">{{g.description || 'Private family space'}}</span>
                  </div>
                  <div class="row" style="gap:8px;flex-wrap:wrap">
                    <span class="pill">Owner/Admin: {{(g.admins && g.admins.length) ? g.admins.join(', ') : '—'}}</span>
                    <span class="badge" [class.green]="g.status==='active'" [class.amber]="g.status!=='active'"><span class="dot"></span>{{g.status || 'active'}}</span>
                    <span class="meta">{{g.members?.length || 0}} members</span>
                  </div>
                </div>
              </td>
            </tr>
            <tr *ngFor="let m of g.members">
              <td style="color:#4B5563">{{g.name}}</td>
              <td style="color:#1F6FEB;font-weight:600">{{(g.admins && g.admins.length) ? g.admins.join(', ') : '—'}}</td>
              <td>
                <div class="row">
                  <div class="post-avatar" style="width:30px;height:30px;border-radius:10px;font-size:11px">{{(m.name||m.email||'U').slice(0,1)}}</div>
                  <div style="font-weight:600">{{m.name}}</div>
                </div>
              </td>
              <td class="meta">{{m.email}}</td>
              <td>
                <span class="badge" [class.blue]="m.role==='owner' || m.role==='admin'" [class.green]="m.role!=='owner' && m.role!=='admin'"><span class="dot"></span>{{m.role}}</span>
              </td>
              <td><span class="badge" [class.green]="m.status==='active'" [class.amber]="m.status!=='active'"><span class="dot"></span>{{m.status}}</span></td>
              <td class="meta">{{m.joinedAt | date:'mediumDate'}}</td>
            </tr>
            <tr *ngIf="!g.members?.length">
              <td colspan="7" class="meta" style="padding:10px 12px">No members in this space.</td>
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
