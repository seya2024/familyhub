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
    <div class="card stat" style="border:1px solid #93C5FD;box-shadow:0 0 0 1px rgba(147,197,253,.25)"><div><div class="meta" style="font-size:10px">Family spaces</div><div class="stat-value">{{families.length}}</div></div><div class="stat-icon">⌂</div></div>
    <div class="card stat" style="border:1px solid #93C5FD;box-shadow:0 0 0 1px rgba(147,197,253,.25)"><div><div class="meta" style="font-size:10px">Active memberships</div><div class="stat-value">{{families.length}}</div></div><div class="stat-icon">👥</div></div>
    <div class="card stat" style="border:1px solid #93C5FD;box-shadow:0 0 0 1px rgba(147,197,253,.25)"><div><div class="meta" style="font-size:10px">Private by design</div><div class="stat-value" style="font-size:10px;margin-top:6px;line-height:1.2">Invitation only</div></div><div class="stat-icon">🔒</div></div>
    <div class="card stat" style="border:1px solid #93C5FD;box-shadow:0 0 0 1px rgba(147,197,253,.25)"><div><div class="meta" style="font-size:10px">Built for connection</div><div class="stat-value" style="font-size:10px;margin-top:6px;line-height:1.2">Memories & events</div></div><div class="stat-icon">✨</div></div>
  </div>

  <div class="grid" style="grid-template-columns:1fr;gap:20px;align-items:start">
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

    <div class="card" style="min-width:0;overflow:visible">
      <div class="row" style="justify-content:space-between;margin-bottom:16px"><div><h3 class="card-title">Your family space(s)</h3><p class="card-sub">Open a family space to see its feed, members, and memories.</p></div></div>
      <div *ngIf="!families.length" class="empty"><strong>No family spaces yet</strong><div style="margin-top:8px">Create your first family space to start sharing moments privately.</div></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px">
        <a class="family-card" *ngFor="let m of families" [routerLink]="['/families', m.family.id]" [style.z-index]="hoverFamily===m.family.id ? 50 : 1" style="position:relative;display:flex;overflow:visible;border:1px solid #DCE8F7;border-radius:14px;padding:0;box-shadow:0 4px 14px rgba(31,42,55,.06);text-decoration:none;color:inherit;background:#fff;min-height:110px;width:100%;box-sizing:border-box">
          <div [style.width]="showCreate ? '96px' : '120px'" [style.minWidth]="showCreate ? '96px' : '120px'" style="background-image:url('/family.png');background-size:cover;background-position:center;background-color:#DCEBFF;border-radius:14px 0 0 14px"></div>
          <div style="padding:12px 14px;flex:1;min-width:0">
          <div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px">
            <div style="min-width:0"><div style="font-weight:700;font-size:14px;line-height:1.3;word-break:break-word">{{m.family.name}}</div><div class="meta" style="margin-top:4px;line-height:1.4;word-break:break-word">{{m.family.description || 'Private family space'}}</div></div>
            <span class="pill" style="flex:0 0 auto">{{m.role}}</span>
          </div>
          <div class="row" style="margin-top:18px;justify-content:space-between;align-items:center">
            <span class="meta" (mouseenter)="hoverFamily=m.family.id" (mouseleave)="hoverFamily=null" (click)="$event.preventDefault(); $event.stopPropagation(); hoverFamily = hoverFamily===m.family.id ? null : m.family.id" style="position:relative;cursor:pointer;text-decoration:underline dotted">
              Members: {{memberCounts[m.family.id] ?? '...'}}
              <div *ngIf="hoverFamily===m.family.id" style="position:absolute;left:0;top:22px;z-index:999;background:#fff;border:1px solid #DCE8F7;border-radius:10px;box-shadow:0 10px 28px rgba(15,23,42,.12);padding:8px;min-width:420px;width:max-content;max-width:520px">
                <div style="font-size:10px;font-weight:700;color:#183B73;margin-bottom:4px">Members ({{membersByFamily[m.family.id]?.length || 0}})</div>
                <div *ngIf="!(membersByFamily[m.family.id]?.length)" class="meta" style="font-size:11px">No members found.</div>
                <table *ngIf="membersByFamily[m.family.id]?.length" style="width:100%;border-collapse:collapse;font-size:9px">
                  <thead>
                    <tr style="background:#1E3A5F;color:#FFFFFF;text-align:left">
                      <th style="padding:2px 6px;font-weight:600;border-bottom:1px solid #2B4C77;width:28px">#</th>
                      <th style="padding:2px 8px;font-weight:600;border-bottom:1px solid #2B4C77">Name</th>
                      <th style="padding:2px 8px;font-weight:600;border-bottom:1px solid #2B4C77">Role</th>
                      <th style="padding:2px 8px;font-weight:600;border-bottom:1px solid #2B4C77">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let mb of membersByFamily[m.family.id]; let i = index" style="border-bottom:1px solid #F1F5F9">
                      <td style="padding:2px 6px;color:#6B7280;white-space:nowrap">{{i + 1}}</td>
                      <td style="padding:2px 8px;color:#1F2A37;font-weight:500;white-space:nowrap;font-size:11px">{{mb.user?.profile?.displayName || mb.user?.email || 'Member'}}</td>
                      <td style="padding:2px 8px;color:#4B5563;white-space:nowrap;font-size:11px">{{mb.role}}</td>
                      <td style="padding:3px 8px"><span style="padding:1px 6px;border-radius:999px;background:#EEF4FF;color:#1F6FEB;font-size:8px;font-weight:600;white-space:nowrap">{{mb.status}}</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </span>
            <div class="row" style="gap:10px;align-items:center">
              <span style="color:var(--primary);font-weight:700">Open space</span>
              <div *ngIf="m.role==='owner'" style="position:relative" (click)="$event.preventDefault(); $event.stopPropagation()">
                <button class="btn btn-ghost btn-sm" style="padding:4px 8px;font-weight:700" (click)="$event.preventDefault(); $event.stopPropagation(); menuFamilyId = menuFamilyId===m.family.id ? null : m.family.id">...</button>
                <div *ngIf="menuFamilyId===m.family.id" style="position:absolute;right:0;top:32px;z-index:50;background:#fff;border:1px solid #E5EAF2;border-radius:10px;box-shadow:0 10px 24px rgba(15,23,42,.12);min-width:140px;padding:6px">
                  <button class="btn btn-ghost btn-sm" style="width:100%;justify-content:flex-start;color:#DC2626" (click)="archiveFamily($event, m.family); menuFamilyId=null">Remove</button>
                </div>
              </div>
            </div>
          </div>
          </div>
        </a>
      </div>
    </div>
  </div>`
})
export class FamiliesPage implements OnInit {
  families: any[] = []; name=''; description=''; error=''; showCreate = false;
  membersByFamily: Record<string, any[]> = {};
  memberCounts: Record<string, number> = {};
  familyPhotos: Record<string, string> = {};
  hoverFamily: string | null = null;
  menuFamilyId: string | null = null;
  constructor(private api: ApiService, public auth: AuthService, private router: Router) {}
  ngOnInit() { if (!this.auth.isLoggedIn) { this.router.navigateByUrl('/login'); return; } this.load(); }
  load() { this.api.get<any[]>('/api/v1/families').subscribe({ next: (r) => { this.families = r as any[]; this.loadMembers(); this.loadPhotos(); }, error: () => this.router.navigateByUrl('/login') }); }
  loadMembers() {
    for (const m of this.families) {
      const id = m?.family?.id; if (!id) continue;
      this.api.get<any[]>('/api/v1/families/' + id + '/members').subscribe({
        next: (rows) => { this.membersByFamily[id] = rows || []; this.memberCounts[id] = (rows || []).length; },
        error: () => { this.membersByFamily[id] = []; this.memberCounts[id] = 0; }
      });
    }
  }
  loadPhotos() {
    for (const m of this.families) {
      const id = m?.family?.id; if (!id) continue;
      this.api.get<any[]>('/api/v1/families/' + id + '/media').subscribe({
        next: (rows) => {
          const img = (rows || []).find((x: any) => (x.mimeType || '').startsWith('image/') && (x.url || x.downloadUrl));
          if (img) this.familyPhotos[id] = img.url || img.downloadUrl;
        },
        error: () => {}
      });
    }
  }
  create() { this.error=''; if(!this.name.trim()) { this.error='Family name is required.'; return; } this.api.post<any>('/api/v1/families', { name: this.name, description: this.description }).subscribe({ next: () => { this.name=''; this.description=''; this.showCreate=false; this.load(); }, error: (e) => this.error = e?.error?.message || e?.error?.error?.message || 'Failed to create family space.' }); }

  archiveFamily(ev: Event, family: any) {
    ev.preventDefault(); ev.stopPropagation();
    const ok = window.confirm(`Remove "${family?.name || 'this family space'}"? Members will be notified that the family space is closed.`);
    if (!ok) return;
    this.api.post(`/api/v1/families/${family.id}/archive`, {}).subscribe({
      next: () => { this.load(); },
      error: (e) => { this.error = e?.error?.message || 'Could not remove family space.'; }
    });
  }
}
