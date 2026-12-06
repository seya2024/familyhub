import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';

/** Platform administration dashboard page. */
@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="page-header">
    <div>
      <h2>{{lang.t('platformOverview')}}</h2>
      <p>{{lang.t('platformOverviewDesc')}}</p>
    </div>
    <div class="row">
      <span class="badge green"><span class="dot"></span> {{lang.t('systemsOperational')}}</span>
      <button class="btn btn-primary" (click)="load()">↻ {{lang.t('refreshData')}}</button>
    </div>
  </div>

  <div class="error" *ngIf="error" style="margin-bottom:18px">{{error}} — showing platform console layout. Start the backend and sign in as a platform admin to load live data.</div>

  <div class="grid grid-4" style="margin-bottom:22px">
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">{{lang.t('totalUsers')}}</div><div class="kpi-icon" style="background:#EEF4FF;color:#1F6FEB">👤</div></div><div class="kpi-value">{{stats.users}}</div><div class="kpi-trend">↑ Platform registered accounts</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">{{lang.t('familySpacesLabel')}}</div><div class="kpi-icon" style="background:#ECFDF8;color:#0FA3A3">⌂</div></div><div class="kpi-value">{{stats.families}}</div><div class="kpi-trend" style="color:#0F766E">Private communities created</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">{{lang.t('postsShared')}}</div><div class="kpi-icon" style="background:#FFF7ED;color:#D97706">✦</div></div><div class="kpi-value">{{stats.posts}}</div><div class="kpi-trend" style="color:#B45309">Family feed activity</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">{{lang.t('mediaAssets')}}</div><div class="kpi-icon" style="background:#F5F3FF;color:#7C3AED">▣</div></div><div class="kpi-value">{{stats.media}}</div><div class="kpi-trend" style="color:#6D28D9">Photos, videos & files</div></div>
  </div>

  <div class="split" style="margin-bottom:22px">
    <div class="card">
      <div class="panel-head"><div><h3>{{lang.t('platformActivity')}}</h3><div class="meta">{{lang.t('communityEngagement')}}</div></div><span class="badge blue">Last 7 days</span></div>
      <div class="bar-chart">
        <div class="bar-col" *ngFor="let b of bars"><div class="bar" [class.soft]="b.soft" [style.height.%]="b.v"></div><div class="bar-label">{{b.l}}</div></div>
      </div>
      <div class="grid grid-3" style="margin-top:22px">
        <div style="padding:14px;background:#F8FAFF;border-radius:14px"><div class="meta">Engagement</div><div style="font-weight:800;font-size:20px;margin:6px 0">Healthy</div><div class="progress"><span style="width:78%"></span></div></div>
        <div style="padding:14px;background:#F8FAFF;border-radius:14px"><div class="meta">Storage usage</div><div style="font-weight:800;font-size:20px;margin:6px 0">Moderate</div><div class="progress"><span style="width:46%;background:linear-gradient(90deg,#0FA3A3,#5FD3C4)"></span></div></div>
        <div style="padding:14px;background:#F8FAFF;border-radius:14px"><div class="meta">Safety reports</div><div style="font-weight:800;font-size:20px;margin:6px 0">Low</div><div class="progress"><span style="width:12%;background:linear-gradient(90deg,#F59E0B,#FBBF24)"></span></div></div>
      </div>
    </div>
    <div class="card">
      <div class="panel-head"><div><h3>{{lang.t('systemStatus')}}</h3><div class="meta">{{lang.t('coreServices')}}</div></div></div>
      <div class="list">
        <div class="list-item"><div><div style="font-weight:600">API service</div><div class="meta">NestJS backend</div></div><span class="badge" [class.green]="!error" [class.amber]="!!error"><span class="dot"></span>{{error ? 'Awaiting connection' : 'Healthy'}}</span></div>
        <div class="list-item"><div><div style="font-weight:600">Database</div><div class="meta">PostgreSQL</div></div><span class="badge" [class.green]="!error" [class.amber]="!!error"><span class="dot"></span>{{error ? 'Not connected' : 'Healthy'}}</span></div>
        <div class="list-item"><div><div style="font-weight:600">Cache & queues</div><div class="meta">Redis / BullMQ</div></div><span class="badge amber"><span class="dot"></span>Pending setup</span></div>
        <div class="list-item"><div><div style="font-weight:600">Media storage</div><div class="meta">S3 / MinIO</div></div><span class="badge amber"><span class="dot"></span>Pending setup</span></div>
        <div class="list-item"><div><div style="font-weight:600">Mobile apps</div><div class="meta">Family-facing clients</div></div><span class="badge blue"><span class="dot"></span>Planned</span></div>
      </div>
    </div>
  </div>

  <div class="grid grid-2" style="margin-bottom:22px">
    <div class="card">
      <div class="panel-head"><div><h3>{{lang.t('recentFamilySpaces')}}</h3><div class="meta">Newest communities on the platform</div></div><span class="pill">{{families.length}} total</span></div>
      <div class="table-wrap" *ngIf="families.length; else noFamilies">
        <table>
          <thead><tr><th>Family space</th><th>Status</th><th>Created</th></tr></thead>
          <tbody>
            <tr *ngFor="let f of families">
              <td><div style="font-weight:600">{{f.name}}</div><div class="meta">{{f.description || 'Private family space'}}</div></td>
              <td><span class="badge" [class.green]="f.status==='active'" [class.amber]="f.status!=='active'"><span class="dot"></span>{{f.status || 'active'}}</span></td>
              <td class="meta">{{f.createdAt | date:'mediumDate'}}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ng-template #noFamilies><div class="empty">{{lang.t('noFamiliesYet')}}</div></ng-template>
    </div>

    <div class="card">
      <div class="panel-head"><div><h3>{{lang.t('recentUsers')}}</h3><div class="meta">Latest registered platform accounts</div></div><span class="pill">{{users.length}} shown</span></div>
      <div class="table-wrap" *ngIf="users.length; else noUsers">
        <table>
          <thead><tr><th>User</th><th>Status</th><th>Joined</th></tr></thead>
          <tbody>
            <tr *ngFor="let u of users">
              <td><div class="row"><div class="post-avatar" style="width:34px;height:34px;border-radius:10px;font-size:12px">{{(u.profile?.displayName||u.email||'U').slice(0,1)}}</div><div><div style="font-weight:600">{{u.profile?.displayName || 'Unnamed user'}}</div><div class="meta">{{u.email}}</div></div></div></td>
              <td><span class="badge" [class.green]="u.status==='active'" [class.amber]="u.status!=='active'"><span class="dot"></span>{{u.status || 'active'}}</span></td>
              <td class="meta">{{u.createdAt | date:'mediumDate'}}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ng-template #noUsers><div class="empty">{{lang.t('noUsersYet')}}</div></ng-template>
    </div>
  </div>

  <div class="card">
    <div class="panel-head"><div><h3>{{lang.t('recentAudit')}}</h3><div class="meta">{{lang.t('securityAdminEvents')}}</div></div><span class="badge blue">Audit log</span></div>
    <div class="table-wrap" *ngIf="audit.length; else noAudit">
      <table>
        <thead><tr><th>Action</th><th>Actor</th><th>Family</th><th>Time</th></tr></thead>
        <tbody>
          <tr *ngFor="let a of audit">
            <td><span style="font-weight:600">{{a.action}}</span></td>
            <td class="meta">{{a.actor?.email || a.actorUserId || 'System'}}</td>
            <td class="meta">{{a.family?.name || '—'}}</td>
            <td class="meta">{{a.createdAt | date:'medium'}}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <ng-template #noAudit>
      <div class="list">
        <div class="activity"><div class="activity-icon">🛡</div><div><div style="font-weight:600">{{lang.t('adminConsoleReady')}}</div><div class="meta">Connect the backend to view real audit events, moderation actions, and system activity.</div></div></div>
        <div class="activity"><div class="activity-icon">🔒</div><div><div style="font-weight:600">Private-by-default platform</div><div class="meta">{{lang.t('familySpacesLabel')}} are invitation-only and isolated by tenant boundaries.</div></div></div>
        <div class="activity"><div class="activity-icon">📱</div><div><div style="font-weight:600">Mobile app for families</div><div class="meta">Families will use the mobile experience; this web console is for platform administration.</div></div></div>
      </div>
    </ng-template>
  </div>
  `
})
export class AdminPage implements OnInit {
  dashboard: any;
  users: any[] = [];
  families: any[] = [];
  audit: any[] = [];
  error = '';
  stats = { users: 0, families: 0, posts: 0, media: 0 };
  bars = [
    { l: 'Mon', v: 35, soft: true }, { l: 'Tue', v: 55, soft: false }, { l: 'Wed', v: 45, soft: true },
    { l: 'Thu', v: 72, soft: false }, { l: 'Fri', v: 64, soft: true }, { l: 'Sat', v: 82, soft: false }, { l: 'Sun', v: 58, soft: true },
  ];
  constructor(private api: ApiService, public lang: LanguageService) {}
  ngOnInit() { this.load(); }
  load() {
    this.error = '';
    this.api.get<any>('/api/v1/admin/dashboard').subscribe({
      next: (r) => { this.dashboard = r; this.stats = { users: r.users || 0, families: r.families || 0, posts: r.posts || 0, media: r.media || 0 }; },
      error: (e) => this.error = e?.error?.message || e?.error?.error?.message || 'Admin access required'
    });
    this.api.get<any[]>('/api/v1/admin/users').subscribe({ next: (r) => this.users = (r as any[]).slice(0, 8), error: () => {} });
    this.api.get<any[]>('/api/v1/admin/families').subscribe({ next: (r) => this.families = (r as any[]).slice(0, 8), error: () => {} });
    this.api.get<any[]>('/api/v1/admin/audit-logs').subscribe({ next: (r) => this.audit = (r as any[]).slice(0, 8), error: () => {} });
  }
}
