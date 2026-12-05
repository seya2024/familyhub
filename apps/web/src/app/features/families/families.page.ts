import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="page-header">
    <div>
      <h2>Your family spaces</h2>
      <p>Create a new private space or continue where your family left off.</p>
    </div>
    <button class="btn btn-primary" (click)="showCreate = !showCreate">{{showCreate ? '✕ Close' : '＋ Create family space'}}</button>
  </div>

  <div class="grid grid-4" style="margin-bottom:24px">
    <div class="card stat"><div><div class="meta">Family spaces</div><div class="stat-value">{{families.length}}</div></div><div class="stat-icon">⌂</div></div>
    <div class="card stat"><div><div class="meta">Active memberships</div><div class="stat-value">{{families.length}}</div></div><div class="stat-icon">👥</div></div>
    <div class="card stat"><div><div class="meta">Private by design</div><div class="stat-value" style="font-size:22px;margin-top:14px">Invitation only</div></div><div class="stat-icon">🔒</div></div>
    <div class="card stat"><div><div class="meta">Built for connection</div><div class="stat-value" style="font-size:22px;margin-top:14px">Memories & events</div></div><div class="stat-icon">✨</div></div>
  </div>

  <div class="grid grid-2">
    <div class="card" *ngIf="showCreate">
      <h3 class="card-title">Create a family space</h3>
      <p class="card-sub" style="margin-bottom:18px">A family space is a private home for members, posts, memories, and events.</p>
      <div class="stack">
        <div class="field"><label class="label">Family name</label><input class="input" [(ngModel)]="name" placeholder="e.g. The Mohammed Family"></div>
        <div class="field"><label class="label">Description</label><textarea class="input" rows="4" [(ngModel)]="description" placeholder="What makes this family space special?"></textarea></div>
        <div class="error" *ngIf="error">{{error}}</div>
        <div class="row"><button class="btn btn-primary" (click)="create()">➕ Create family space</button><button class="btn btn-secondary" (click)="showCreate=false">✕ Cancel</button></div>
      </div>
    </div>

    <div class="card" [style.gridColumn]="showCreate ? 'auto' : '1 / -1'">
      <div class="row" style="justify-content:space-between;margin-bottom:16px"><div><h3 class="card-title">Your spaces</h3><p class="card-sub">Open a family space to see its feed, members, and memories.</p></div></div>
      <div *ngIf="!families.length" class="empty"><strong>No family spaces yet</strong><div style="margin-top:8px">Create your first family space to start sharing moments privately.</div></div>
      <div class="grid" [class.grid-2]="!showCreate" style="gap:16px">
        <a class="family-card" *ngFor="let m of families" [routerLink]="['/families', m.family.id]">
          <div class="row" style="justify-content:space-between;align-items:flex-start">
            <div class="row"><div class="post-avatar" style="width:48px;height:48px;border-radius:16px">{{(m.family.name||'F').slice(0,1)}}</div><div><div style="font-weight:700;font-size:17px">{{m.family.name}}</div><div class="meta">{{m.family.description || 'Private family space'}}</div></div></div>
            <span class="pill">{{m.role}}</span>
          </div>
          <div class="row" style="margin-top:18px;justify-content:space-between">
            <span class="meta">Status: {{m.status}}</span>
            <span style="color:var(--primary);font-weight:700">Open space →</span>
          </div>
        </a>
      </div>
    </div>
  </div>`
})
export class FamiliesPage implements OnInit {
  families: any[] = []; name=''; description=''; error=''; showCreate = false;
  constructor(private api: ApiService, public auth: AuthService, private router: Router) {}
  ngOnInit() { if (!this.auth.isLoggedIn) { this.router.navigateByUrl('/login'); return; } this.load(); }
  load() { this.api.get<any[]>('/api/v1/families').subscribe({ next: (r) => this.families = r as any[], error: () => this.router.navigateByUrl('/login') }); }
  create() { this.error=''; if(!this.name.trim()) { this.error='Family name is required.'; return; } this.api.post<any>('/api/v1/families', { name: this.name, description: this.description }).subscribe({ next: () => { this.name=''; this.description=''; this.showCreate=false; this.load(); }, error: (e) => this.error = e?.error?.message || e?.error?.error?.message || 'Failed to create family space.' }); }
}
