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
      <p>Platform users grouped by family space and space admin.</p>
    </div>
    <button class="btn btn-primary" (click)="load()">Refresh</button>
  </div>

  <div class="error" *ngIf="error" style="margin-bottom:18px">{{error}}</div>

  <div class="card" *ngIf="!groups.length && !error">
    <div class="empty">No family spaces/users found.</div>
  </div>

  <div class="card" *ngFor="let g of groups" style="margin-bottom:18px">
    <div class="panel-head">
      <div>
        <h3 style="margin:0">{{g.name}}</h3>
        <div class="meta">{{g.description || 'Private family space'}} · {{g.members?.length || 0}} members</div>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <span class="badge" [class.green]="g.status==='active'" [class.amber]="g.status!=='active'"><span class="dot"></span>{{g.status || 'active'}}</span>
        <span class="pill">Space admin: {{(g.admins && g.admins.length) ? g.admins.join(', ') : '—'}}</span>
      </div>
    </div>

    <div class="table-wrap" *ngIf="g.members?.length; else noMembers">
      <table>
        <thead>
          <tr>
            <th>User</th>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Joined</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let m of g.members">
            <td>
              <div class="row">
                <div class="post-avatar" style="width:32px;height:32px;border-radius:10px;font-size:12px">{{(m.name||m.email||'U').slice(0,1)}}</div>
                <div style="font-weight:600">{{m.name}}</div>
              </div>
            </td>
            <td class="meta">{{m.email}}</td>
            <td>
              <span class="badge" [class.blue]="m.role==='owner' || m.role==='admin'" [class.green]="m.role==='member'"><span class="dot"></span>{{m.role}}</span>
            </td>
            <td><span class="badge" [class.green]="m.status==='active'" [class.amber]="m.status!=='active'"><span class="dot"></span>{{m.status}}</span></td>
            <td class="meta">{{m.joinedAt | date:'mediumDate'}}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ng-template #noMembers><div class="empty">No members in this space.</div></ng-template>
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
