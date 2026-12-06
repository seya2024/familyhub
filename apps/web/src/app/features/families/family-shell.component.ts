import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { UiService } from '../../core/ui.service';
import { LanguageService } from '../../core/language.service';

/** Family workspace header/navigation used by family detail pages. */
@Component({
  selector: 'family-shell',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
  <div class="card" style="margin-bottom:20px;padding:24px">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <div class="row" style="gap:16px">
        <div class="post-avatar" style="width:54px;height:54px;border-radius:18px;font-size:20px">{{(family?.name||'F').slice(0,1)}}</div>
        <div>
          <div class="row" style="gap:10px;margin-bottom:4px"><h2 style="margin:0;font-size:26px;letter-spacing:-.02em">{{family?.name || lang.t('familySpace')}}</h2><span class="badge green"><span class="dot"></span>{{family?.status || 'active'}}</span></div>
          <div class="muted">{{family?.description || 'Private family space overview and management.'}}</div>
        </div>
      </div>
      <div class="toolbar">
        <a class="btn btn-secondary" [routerLink]="['/families', familyId]" routerLinkActive="active">📰 Feed</a>
        <a class="btn btn-secondary" [routerLink]="['/families', familyId,'members']" routerLinkActive="active">👥 Members</a>
        <a class="btn btn-secondary" [routerLink]="['/families', familyId,'albums']" routerLinkActive="active">📷 Albums</a>
        <a class="btn btn-secondary" [routerLink]="['/families', familyId,'memories']" routerLinkActive="active">📖 Memories</a>
        <a class="btn btn-secondary" [routerLink]="['/families', familyId,'events']" routerLinkActive="active">📅 Events</a>
        <a class="btn btn-secondary" [routerLink]="['/families', familyId,'messages']" routerLinkActive="active">💬 Messages</a>
        <div style="position:relative">
          <button class="btn btn-secondary" (click)="menuOpen=!menuOpen" [title]="lang.t('more')">...</button>
          <div *ngIf="menuOpen" class="card" style="position:absolute;right:0;top:46px;z-index:40;min-width:180px;padding:8px;box-shadow:var(--shadow-lg)">
            <button class="btn btn-ghost" style="width:100%;justify-content:flex-start;padding:10px 12px" (click)="exportFamily(); menuOpen=false">{{lang.t('exportData')}}</button>
          </div>
        </div>
      </div>
    </div>
  </div>`
})
export class FamilyShellComponent {
  constructor(private api: ApiService, private ui: UiService, public lang: LanguageService) {}
  @Input() family: any;
  @Input() familyId = '';
  menuOpen = false;
  /** Export family data as a downloadable JSON file. */
  exportFamily() {
    this.api.get(`/api/v1/families/${this.familyId}/export`).subscribe({
      next: (r: any) => {
        const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (this.family?.name || 'family') + '-export.json';
        a.click();
        URL.revokeObjectURL(a.href);
        this.ui.success('Export ready', 'Family data JSON downloaded.');
      },
      error: (e: any) => this.ui.error('Export failed', e?.error?.message || 'Could not export data.')
    });
  }
}

