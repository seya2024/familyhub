import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/api.service';

/** Notifications page for platform/admin user. */
@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="page-header">
    <div><h2>Notifications</h2><p>Platform and family activity updates delivered to your account.</p></div>
    <button class="btn btn-secondary" (click)="markAll()">✓ Mark all as read</button>
  </div>
  <div class="card">
    <div *ngIf="!items.length" class="empty"><strong>You're all caught up</strong><div style="margin-top:8px">New notifications will appear here when activity happens.</div></div>
    <div class="list">
      <div class="activity" *ngFor="let n of items">
        <div class="activity-icon">🔔</div>
        <div style="flex:1">
          <div class="row" style="justify-content:space-between"><div style="font-weight:700">{{n.title}}</div><span class="meta">{{n.createdAt | date:'medium'}}</span></div>
          <div class="meta" style="margin-top:4px">{{n.body}}</div>
        </div>
        <span class="badge" [class.blue]="!n.readAt" [class.green]="!!n.readAt">{{n.readAt ? 'Read' : 'New'}}</span>
      </div>
    </div>
  </div>`
})
export class NotificationsPage implements OnInit {
  items: any[] = [];
  constructor(private api: ApiService) {}
  ngOnInit() { this.load(); }
  load() { this.api.get<any[]>('/api/v1/notifications').subscribe({ next: (r) => this.items = r as any[], error: () => {} }); }
  markAll() { this.api.post('/api/v1/notifications/read-all', {}).subscribe(() => this.load()); }
}
