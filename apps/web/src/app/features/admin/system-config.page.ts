import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { UiService } from '../../core/ui.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="stack" style="gap:16px">
  <div class="card" style="margin:0">
    <div class="panel-head">
      <div>
        <h2 style="margin:0 0 6px">System Configuration</h2>
        <div class="meta">Centralized platform settings (standalone module). Values are stored in DB and editable by admins.</div>
      </div>
      <div class="row" style="gap:8px">
        <button class="btn btn-secondary" (click)="load()">Refresh</button>
        <button class="btn btn-primary" (click)="saveCategory()" [disabled]="saving">{{saving ? 'Saving...' : 'Save tab changes'}}</button>
      </div>
    </div>
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <button class="btn" *ngFor="let c of categories" [class.btn-primary]="tab===c" [class.btn-secondary]="tab!==c" (click)="tab=c">{{label(c)}}</button>
    </div>
  </div>

  <div class="card" style="margin:0">
    <div class="panel-head">
      <div>
        <h3 style="margin:0 0 4px">{{label(tab)}}</h3>
        <div class="meta">Configure {{label(tab).toLowerCase()}} settings.</div>
      </div>
      <span class="pill">{{itemsFor(tab).length}} settings</span>
    </div>

    <div class="stack">
      <div *ngFor="let cfg of itemsFor(tab)" class="list-item" style="align-items:flex-start;gap:12px">
        <div style="flex:1;min-width:0">
          <div style="font-weight:700">{{cfg.key}}</div>
          <div class="meta" style="margin-top:4px">{{cfg.description || 'No description'}} <span *ngIf="cfg.requiresRestart">· Restart required</span> <span *ngIf="cfg.isPublic">· Public</span></div>
        </div>
        <div style="width:min(420px,100%)">
          <ng-container [ngSwitch]="cfg.dataType">
            <select *ngSwitchCase="'boolean'" class="input" [(ngModel)]="cfg.valueJson">
              <option [ngValue]="true">Enabled / True</option>
              <option [ngValue]="false">Disabled / False</option>
            </select>
            <input *ngSwitchCase="'number'" class="input" type="number" [(ngModel)]="cfg.valueJson">
            <textarea *ngSwitchCase="'json'" class="input" rows="3" [ngModel]="jsonText(cfg)" (ngModelChange)="setJson(cfg,$event)"></textarea>
            <input *ngSwitchDefault class="input" [(ngModel)]="cfg.valueJson">
          </ng-container>
        </div>
      </div>
      <div *ngIf="!itemsFor(tab).length" class="empty">No settings in this category.</div>
    </div>
  </div>
</div>
`
})
export class SystemConfigPage implements OnInit {
  tab = 'general';
  configs: any[] = [];
  categories: string[] = [];
  saving = false;
  constructor(private api: ApiService, private ui: UiService) {}

  ngOnInit() { this.load(); }

  load() {
    this.api.get<any[]>('/api/v1/system-config').subscribe({
      next: (r) => {
        this.configs = (r || []).map((c:any) => ({ ...c, valueJson: c.valueJson }));
        this.categories = Array.from(new Set(this.configs.map((c:any) => c.category)));
        if (!this.categories.includes(this.tab) && this.categories.length) this.tab = this.categories[0];
      },
      error: (e:any) => this.ui.error('Could not load system config', e?.error?.message || 'Try again.')
    });
  }

  itemsFor(cat: string) { return this.configs.filter(c => c.category === cat); }
  label(cat: string) { return (cat || '').replace(/_/g,' ').replace(/w/g, m => m.toUpperCase()); }
  jsonText(cfg:any){ try { return JSON.stringify(cfg.valueJson ?? null, null, 2); } catch { return String(cfg.valueJson ?? ''); } }
  setJson(cfg:any, text:string){ try { cfg.valueJson = JSON.parse(text); } catch { cfg.valueJson = text; } }

  saveCategory() {
    const items = this.itemsFor(this.tab).map(c => ({ key: c.key, value: c.valueJson }));
    if (!items.length) return;
    this.saving = true;
    this.api.patch<any[]>('/api/v1/system-config/bulk/update', { items }).subscribe({
      next: () => { this.saving = false; this.ui.success('Configuration saved', this.label(this.tab) + ' settings updated.'); this.load(); },
      error: (e:any) => { this.saving = false; this.ui.error('Could not save configuration', e?.error?.message || 'Try again.'); }
    });
  }
}
