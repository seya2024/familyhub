import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { DateTextComponent } from '../../shared/calendar/date-text.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DateTextComponent],
  template: `
  <div class="page-header">
    <div>
      <h2>Your family spaces</h2>
      <p>Create a new private space or continue where your family left off.</p>
    </div>
    <button class="btn btn-primary" (click)="showCreate = !showCreate">{{showCreate ? '✕ Close' : '＋ Build Your Family Community'}}</button>
  </div>

  <div class="grid grid-4" style="margin-bottom:24px">
    <div class="card stat" style="border:1px solid #93C5FD;box-shadow:0 0 0 1px rgba(147,197,253,.25)"><div><div class="meta" style="font-size:10px">Family spaces</div><div class="stat-value">{{families.length}}</div></div><div class="stat-icon">⌂</div></div>
    <div class="card stat" style="border:1px solid #93C5FD;box-shadow:0 0 0 1px rgba(147,197,253,.25)"><div><div class="meta" style="font-size:10px">Active memberships</div><div class="stat-value">{{families.length}}</div></div><div class="stat-icon">👥</div></div>
    <div class="card stat" style="border:1px solid #93C5FD;box-shadow:0 0 0 1px rgba(147,197,253,.25)"><div><div class="meta" style="font-size:10px">Private by design</div><div class="stat-value" style="font-size:10px;margin-top:6px;line-height:1.2">Invitation only</div></div><div class="stat-icon">🔒</div></div>
    <div class="card stat" style="border:1px solid #93C5FD;box-shadow:0 0 0 1px rgba(147,197,253,.25)"><div><div class="meta" style="font-size:10px">Built for connection</div><div class="stat-value" style="font-size:10px;margin-top:6px;line-height:1.2">Memories & events</div></div><div class="stat-icon">✨</div></div>
  </div>

  <div class="grid" style="grid-template-columns:1fr;gap:20px;align-items:start">
    <div class="card" *ngIf="showCreate">
      <h3 class="card-title">Build Your Family Community</h3>
      <p class="card-sub" style="margin-bottom:18px">A family space is a private home for members, posts, memories, and events.</p>
      <div class="stack">
        <div class="field"><label class="label">Family name</label><input class="input" [(ngModel)]="name" placeholder="e.g. The Mohammed Family"></div>
        <div class="field"><label class="label">Description</label><textarea class="input" rows="4" [(ngModel)]="description" placeholder="What makes this family space special?"></textarea></div>
        <div class="error" *ngIf="error">{{error}}</div>
        <div class="row"><button class="btn btn-primary" (click)="create()">➕ Build Your Family Community</button><button class="btn btn-secondary" (click)="showCreate=false">✕ Cancel</button></div>
      </div>
    </div>

    <div class="card" style="min-width:0;overflow:visible">
      <div class="row" style="justify-content:space-between;margin-bottom:16px"><div><h3 class="card-title">Your family space(s)</h3><p class="card-sub">Open a family space to see its feed, members, and memories.</p></div></div>
      <div *ngIf="!families.length" class="empty"><strong>No family spaces yet</strong><div style="margin-top:8px">Create your first family space to start sharing moments privately.</div></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px">
        <a class="family-card" *ngFor="let m of families" [routerLink]="['/families', m.family.id]" [style.z-index]="hoverFamily===m.family.id ? 50 : 1" [style.opacity]="m.family.status==='archived' ? '0.92' : '1'" [style.border]="m.family.status==='archived' ? '1px solid #FCD34D' : '1px solid #DCE8F7'" [style.borderTop]="m.family.status==='archived' ? '4px solid #F59E0B' : '4px solid #2F80ED'" [style.background]="m.family.status==='archived' ? '#FFFBEB' : '#fff'" [style.boxShadow]="m.family.status==='archived' ? '0 6px 18px rgba(245,158,11,.12)' : '0 4px 14px rgba(31,42,55,.06)'" style="position:relative;display:flex;overflow:visible;border-radius:14px;padding:0;text-decoration:none;color:inherit;min-height:110px;width:100%;box-sizing:border-box">
          <div *ngIf="m.role==='owner'" style="position:absolute;top:8px;right:8px;z-index:60" (click)="$event.preventDefault(); $event.stopPropagation()">
            <button class="btn btn-ghost btn-sm" title="Actions" style="padding:2px 8px;font-weight:700;line-height:1;font-size:16px;min-width:0" (click)="$event.preventDefault(); $event.stopPropagation(); menuFamilyId = menuFamilyId===m.family.id ? null : m.family.id">...</button>
            <div *ngIf="menuFamilyId===m.family.id" style="position:absolute;right:0;top:100%;margin-top:6px;z-index:70;background:#fff;border:1px solid #E5EAF2;border-radius:10px;box-shadow:0 10px 24px rgba(15,23,42,.12);min-width:150px;padding:4px">
              <button class="btn btn-ghost btn-sm" style="width:100%;justify-content:flex-start;font-size:12px;padding:6px 8px" (click)="startEditFamily($event, m.family); menuFamilyId=null">Edit</button>
              <button *ngIf="m.family.status==='archived'" class="btn btn-ghost btn-sm" style="width:100%;justify-content:flex-start;font-size:12px;padding:6px 8px" (click)="setFamilyStatus($event, m.family, 'active'); menuFamilyId=null">Activate</button>
              <button *ngIf="m.family.status!=='archived'" class="btn btn-ghost btn-sm" style="width:100%;justify-content:flex-start;color:#DC2626;font-size:12px;padding:6px 8px" (click)="archiveFamily($event, m.family); menuFamilyId=null">Delete</button>
            </div>
          </div>
          <div [style.width]="showCreate ? '96px' : '120px'" [style.minWidth]="showCreate ? '96px' : '120px'" [style.backgroundImage]="'url(' + ((m.family.settingsJson?.thumbnailUrl) || '/family.png') + ')'" style="background-size:cover;background-position:center;background-color:#DCEBFF;border-radius:14px 0 0 14px"></div>
          <div style="padding:12px 14px;flex:1;min-width:0">
          <div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px;padding-right:28px">
            <div style="min-width:0;flex:1">
              <ng-container *ngIf="editingFamilyId!==m.family.id; else editFam">
                <div style="font-weight:700;font-size:13px;line-height:1.3;word-break:break-word">{{m.family.name}}</div>
                <div class="meta" style="margin-top:4px;line-height:1.4;word-break:break-word;font-size:12px">{{m.family.description || 'Private family space'}}</div>
              </ng-container>
              <ng-template #editFam>
                <div class="stack" style="gap:8px" (click)="$event.preventDefault(); $event.stopPropagation()">
                  <input class="input" [(ngModel)]="editName" placeholder="Family name">
                  <textarea class="input" rows="2" [(ngModel)]="editDescription" placeholder="Description"></textarea>
                  <div class="row" style="gap:8px"><button class="btn btn-primary btn-sm" (click)="saveFamily($event, m.family.id)" [disabled]="savingFamily">{{savingFamily ? 'Saving...' : 'Save'}}</button><button class="btn btn-secondary btn-sm" (click)="cancelEditFamily($event)">Cancel</button></div>
                </div>
              </ng-template>
            </div>
            <div class="row" style="gap:6px;align-items:center;flex:0 0 auto"><span class="pill" [style.background]="m.family.status==='archived' ? '#FEF2F2' : '#ECFDF5'" [style.color]="m.family.status==='archived' ? '#B91C1C' : '#166534'" [style.border]="m.family.status==='archived' ? '1px solid #FECACA' : '1px solid #BBF7D0'">{{m.family.status==='archived' ? 'Inactive' : 'Activated'}}</span></div>
          </div>
          <div class="row" style="margin-top:18px;justify-content:space-between;align-items:center">
            <span class="meta" (mouseenter)="hoverFamily=m.family.id" (mouseleave)="hoverFamily=null" (click)="$event.preventDefault(); $event.stopPropagation(); hoverFamily = hoverFamily===m.family.id ? null : m.family.id" style="position:relative;cursor:pointer;text-decoration:underline dotted">
              Members: {{memberCounts[m.family.id] ?? '...'}}
              <div *ngIf="hoverFamily===m.family.id" style="position:absolute;right:0;left:auto;top:24px;z-index:9999;background:#fff;border:1px solid #DCE8F7;border-radius:10px;box-shadow:0 14px 34px rgba(15,23,42,.18);padding:6px 8px;width:max-content;max-width:min(820px, calc(100vw - 48px));overflow:auto">
                <div style="font-size:9px;font-weight:700;color:#183B73;margin-bottom:4px">Members ({{membersByFamily[m.family.id]?.length || 0}})</div>
                <div *ngIf="!(membersByFamily[m.family.id]?.length)" class="meta" style="font-size:10px">No members found.</div>
                <table *ngIf="membersByFamily[m.family.id]?.length" style="width:100%;border-collapse:collapse;font-size:9px;line-height:1.2">
                  <thead>
                    <tr style="background:#1E3A5F;color:#FFFFFF;text-align:left">
                      <th style="padding:2px 5px;font-weight:600;border-bottom:1px solid #2B4C77;width:24px">SN</th>
                      <th style="padding:2px 6px;font-weight:600;border-bottom:1px solid #2B4C77">Name</th>
                      <th style="padding:2px 6px;font-weight:600;border-bottom:1px solid #2B4C77">Email</th>
                      <th style="padding:2px 6px;font-weight:600;border-bottom:1px solid #2B4C77">Phone</th>
                      <th style="padding:2px 6px;font-weight:600;border-bottom:1px solid #2B4C77">Address</th>
                      <th style="padding:2px 6px;font-weight:600;border-bottom:1px solid #2B4C77">Date Of Birth</th>
                      <th style="padding:2px 6px;font-weight:600;border-bottom:1px solid #2B4C77">Gender</th>
                      <th style="padding:2px 6px;font-weight:600;border-bottom:1px solid #2B4C77">Joined Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let mb of membersByFamily[m.family.id]; let i = index" style="border-bottom:1px solid #F1F5F9">
                      <td style="padding:2px 5px;color:#6B7280;white-space:nowrap">{{i + 1}}</td>
                      <td style="padding:2px 6px;color:#1F2A37;font-weight:500;white-space:nowrap">{{mb.user?.profile?.displayName || mb.user?.email || 'Member'}}</td>
                      <td style="padding:2px 6px;color:#4B5563;white-space:nowrap">{{mb.user?.email || '-'}}</td>
                      <td style="padding:2px 6px;color:#4B5563;white-space:nowrap">{{mb.user?.phone || '-'}}</td>
                      <td style="padding:2px 6px;color:#4B5563;white-space:nowrap">{{mb.user?.profile?.address || '-'}}</td>
                      <td style="padding:2px 6px;color:#4B5563;white-space:nowrap"><app-date-text [value]="mb.user?.profile?.dateOfBirth"></app-date-text></td>
                      <td style="padding:2px 6px;color:#4B5563;white-space:nowrap">{{(mb.user?.profile?.gender==='male'?'Male':mb.user?.profile?.gender==='female'?'Female':mb.user?.profile?.gender) || '-'}}</td>
                      <td style="padding:2px 6px;color:#4B5563;white-space:nowrap"><app-date-text [value]="mb.joinedAt || mb.createdAt"></app-date-text></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </span>
                        <div class="row" style="gap:10px;align-items:center">
              <span style="color:var(--primary);font-weight:700;display:inline-flex;align-items:center;gap:6px">Go to space <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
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
  @HostListener('document:click') onDocumentClick() { this.hoverFamily = null; this.menuFamilyId = null; }
  menuFamilyId: string | null = null;
  editingFamilyId: string | null = null;
  editName=''; editDescription=''; savingFamily=false;
  ageFrom(dob: any): string {
    if (!dob) return '-';
    const d = new Date(dob); if (isNaN(d.getTime())) return '-';
    const now = new Date(); let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth(); if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age >= 0 ? String(age) : '-';
  }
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
    // Global confirmation modal handles confirmation.
    this.api.post(`/api/v1/families/${family.id}/archive`, {}).subscribe({
      next: () => { this.load(); },
      error: (e) => { this.error = e?.error?.message || 'Could not remove family space.'; }
    });
  }

  startEditFamily(ev: Event, family: any) {
    ev.preventDefault(); ev.stopPropagation();
    this.editingFamilyId = family.id;
    this.editName = family.name || '';
    this.editDescription = family.description || '';
  }
  cancelEditFamily(ev?: Event) {
    ev?.preventDefault(); ev?.stopPropagation();
    this.editingFamilyId = null; this.editName = ''; this.editDescription = '';
  }
  saveFamily(ev: Event, familyId: string) {
    ev.preventDefault(); ev.stopPropagation();
    if (!this.editName.trim()) { this.error = 'Family name is required.'; return; }
    this.savingFamily = true;
    this.api.patch('/api/v1/families/' + familyId, { name: this.editName, description: this.editDescription }).subscribe({
      next: () => { this.savingFamily = false; this.editingFamilyId = null; this.load(); },
      error: (e) => { this.savingFamily = false; this.error = e?.error?.message || 'Could not update family space.'; }
    });
  }
  async onThumbFile(ev: Event, family: any) {
    ev.preventDefault(); ev.stopPropagation();
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.onerror = () => reject(r.error);
        r.readAsDataURL(file);
      });
      const media: any = await firstValueFrom(this.api.post('/api/v1/families/' + family.id + '/media/upload', { originalName: file.name, mimeType: file.type || 'image/jpeg', dataBase64 }));
      const key = String(media?.storageKey || '').replace(/^\\+/, '');
      const url = media?.downloadUrl || media?.url || (key ? '/uploads/' + key : '');
      if (!url) throw new Error('Upload did not return a file URL');
      await firstValueFrom(this.api.patch('/api/v1/families/' + family.id, { thumbnailUrl: url }));
      this.load();
    } catch (e: any) {
      this.error = e?.error?.message || e?.message || 'Could not update thumbnail.';
    } finally {
      input.value = '';
      this.menuFamilyId = null;
    }
  }
  setFamilyStatus(ev: Event, family: any, status: 'active' | 'archived') {
    ev.preventDefault(); ev.stopPropagation();
    const path = status === 'active' ? 'activate' : 'archive';
    this.api.post('/api/v1/families/' + family.id + '/' + path, {}).subscribe({
      next: () => this.load(),
      error: (e) => this.error = e?.error?.message || 'Could not update family status.'
    });
  }
}
