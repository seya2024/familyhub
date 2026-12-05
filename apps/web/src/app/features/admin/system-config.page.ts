import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UiService } from '../../core/ui.service';
import { AdminLookupsService } from './admin-lookups.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="card" style="max-width:1100px">
  <div class="panel-head">
    <div>
      <h2 style="margin:0 0 6px">System Configuration</h2>
      <div class="meta">Manage platform-wide lookup/configuration values.</div>
    </div>
    <span class="pill">Admin</span>
  </div>

  <div class="card" style="margin:0;box-shadow:none;border:1px solid #e5e7eb">
    <div class="panel-head">
      <div>
        <h3 style="margin:0 0 4px">Family relationships</h3>
        <div class="meta">These options appear in the invitation relationship dropdown.</div>
      </div>
      <div class="row" style="gap:8px">
        <button class="btn btn-secondary" (click)="add()">+ Add relationship</button>
        <button class="btn btn-primary" (click)="save()" [disabled]="saving">{{saving ? 'Saving...' : 'Save changes'}}</button>
      </div>
    </div>

    <div class="stack">
      <div *ngFor="let r of relationships; let i = index; trackBy: trackByIndex" class="row" style="gap:8px;align-items:center">
        <input class="input" [(ngModel)]="relationships[i]" placeholder="Relationship name" style="flex:1">
        <button class="btn btn-secondary" (click)="move(i,-1)" [disabled]="i===0">Up</button>
        <button class="btn btn-secondary" (click)="move(i,1)" [disabled]="i===relationships.length-1">Down</button>
        <button class="btn" style="color:#B91C1C;background:#FEF2F2" (click)="remove(i)">Remove</button>
      </div>
      <div *ngIf="!relationships.length" class="empty">No relationships configured.</div>
    </div>
  </div>
</div>
`
})
export class SystemConfigPage implements OnInit {
  relationships: string[] = [];
  saving = false;
  constructor(private lookups: AdminLookupsService, private ui: UiService) {}

  ngOnInit() { this.load(); }
  load() {
    this.lookups.getRelationships().subscribe({
      next: (r:any) => this.relationships = (r?.items || []).map((x:any) => String(x)),
      error: (e:any) => this.ui.error('Could not load relationships', e?.error?.message || 'Please try again.')
    });
  }
  add() { this.relationships.push(''); }
  remove(i: number) { this.relationships.splice(i, 1); }
  move(i: number, dir: -1 | 1) { const j = i + dir; if (j < 0 || j >= this.relationships.length) return; [this.relationships[i], this.relationships[j]] = [this.relationships[j], this.relationships[i]]; }
  trackByIndex(i: number) { return i; }
  save() {
    const clean = Array.from(new Set(this.relationships.map((s) => String(s || '').trim()).filter(Boolean)));
    if (!clean.length) { this.ui.warn('No relationships', 'Add at least one relationship.'); return; }
    this.saving = true;
    this.lookups.saveRelationships(clean).subscribe({
      next: (r:any) => { this.saving = false; this.relationships = (r?.items || clean).map((x:any) => String(x)); this.ui.success('System configuration saved'); },
      error: (e:any) => { this.saving = false; this.ui.error('Could not save', e?.error?.message || 'Please try again.'); }
    });
  }
}
