import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { UiService } from '../../core/ui.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="stack" style="gap:10px">
    <div class="card" style="margin:0;padding:14px">
    <div class="panel-head">
      <div>
        <h2 style="margin:0 0 2px;font-size:18px">System Configuration</h2>
        <div class="meta" style="font-size:12px">Manage platform settings by category. Changes are saved per selected section.</div>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn btn-secondary" (click)="load()">Refresh</button>
        <button class="btn btn-primary" (click)="saveCategory()" [disabled]="saving">{{saving ? 'Saving...' : 'Save Changes'}}</button>
      </div>
    </div>
  </div>

  <div class="config-layout" style="display:grid;grid-template-columns:250px 1fr;gap:12px;align-items:start">
    <div class="card" style="margin:0;padding:10px;position:sticky;top:12px">
      <div class="meta" style="font-size:11px;margin:4px 6px 8px;font-weight:700;letter-spacing:.04em;text-transform:uppercase">Sections</div>
      <div class="stack" style="gap:6px">
        <button *ngFor="let c of categories" (click)="tab=c"
          class="btn" [class.btn-primary]="tab===c" [class.btn-secondary]="tab!==c"
          style="width:100%;justify-content:space-between;text-align:left;border-radius:10px;padding:9px 10px;font-size:12px">
          <span class="row" style="gap:8px"><span style="width:18px;display:inline-flex;justify-content:center">{{icon(c)}}</span><span>{{label(c)}}</span></span>
          <span style="font-weight:700">+</span>
        </button>
      </div>
    </div>

    <div class="card" style="margin:0;padding:14px">
      <div class="panel-head" style="margin-bottom:14px">
        <div>
          <h3 style="margin:0 0 4px;font-size:16px">{{label(tab)}}</h3>
          <div class="meta">Configure {{label(tab).toLowerCase()}} settings for FamilyHub.</div>
        </div>
        <span class="pill">{{itemsFor(tab).length}} settings</span>
      </div>

      <div class="stack" style="gap:12px">
      <div *ngFor="let cfg of itemsFor(tab)" style="display:grid;grid-template-columns:minmax(220px,1.2fr) minmax(260px,1fr);gap:14px;align-items:start;padding:14px;border:1px solid #e5e7eb;border-radius:14px;background:#fcfdff">
        <div>
          <div style="font-weight:600;color:#0f172a;font-size:13px">{{prettyKey(cfg.key)}}</div>
          <div class="meta" style="margin-top:4px">{{cfg.description || 'No description provided.'}}</div>
          <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">
            <span class="pill" style="font-size:11px">{{cfg.dataType}}</span>
            <span class="pill" style="font-size:11px" *ngIf="cfg.isPublic">Public</span>
            <span class="pill" style="font-size:11px;background:#fff7ed;color:#9a3412" *ngIf="cfg.requiresRestart">Restart required</span>
          </div>
        </div>
        <div>
          <ng-container *ngIf="cfg.key==='localization.calendar_system' || cfg.key==='localization.secondary_calendar_system'; else normalField">
              <div class="row" style="gap:12px;flex-wrap:wrap">
                <label class="row" style="gap:6px;font-size:12px"><input type="radio" [name]="cfg.key" value="ethiopian" [(ngModel)]="cfg._draft"> EC (Ethiopian)</label>
                <label class="row" style="gap:6px;font-size:12px"><input type="radio" [name]="cfg.key" value="gregorian" [(ngModel)]="cfg._draft"> GC (Gregorian)</label>
              </div>
            </ng-container>
            <ng-template #normalField>
            <ng-container [ngSwitch]="cfg.dataType">
              <select *ngSwitchCase="'boolean'" class="input" [(ngModel)]="cfg._draft" style="padding:8px 10px;font-size:12px">
                <option [ngValue]="true">On</option>
                <option [ngValue]="false">Off</option>
              </select>
              <input *ngSwitchCase="'number'" class="input" type="number" [(ngModel)]="cfg._draft" style="padding:8px 10px;font-size:12px">
              <textarea *ngSwitchCase="'json'" class="input" rows="2" style="padding:8px 10px;font-size:12px" [ngModel]="jsonText(cfg)" (ngModelChange)="setJson(cfg,$event)"></textarea>
              <input *ngSwitchDefault class="input" [(ngModel)]="cfg._draft" style="padding:8px 10px;font-size:12px">
            </ng-container>
            </ng-template>
          <div class="meta" style="margin-top:6px">Key: {{cfg.key}}</div>
        </div>
      </div>
      <div *ngIf="!itemsFor(tab).length" class="empty">No settings in this category.</div>
    </div>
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
        this.configs = (r || []).map((c:any) => ({ ...c, valueJson: c.valueJson, _draft: c.valueJson }));
        this.categories = Array.from(new Set(this.configs.map((c:any) => c.category)));
        const preferred = ['general','registration','auth','family','subscription','content','storage','notifications','privacy','security','child_protection','localization'];
        this.categories.sort((a,b)=>{ const ia=preferred.indexOf(a); const ib=preferred.indexOf(b); return (ia===-1?999:ia)-(ib===-1?999:ib) || a.localeCompare(b); });
        if (!this.categories.includes(this.tab) && this.categories.length) this.tab = this.categories[0];
      },
      error: (e:any) => this.ui.error('Could not load system config', e?.error?.message || 'Try again.')
    });
  }

  itemsFor(cat: string) { return this.configs.filter(c => c.category === cat); }
  label(cat: string) { return String(cat || '').replace(/[_-]/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()).trim(); }
  icon(cat: string) {
    const map: Record<string,string> = { general:'⚙️', registration:'📝', auth:'🔐', family:'👨‍👩‍👧', subscription:'💳', content:'🗂️', storage:'💾', notifications:'🔔', privacy:'🛡️', security:'🔒', child_protection:'🧒', localization:'🌍', communication:'💬', integration:'🔌', system:'🖥️' };
    return map[String(cat||'').toLowerCase()] || '➕';
  }
  prettyKey(key: string) { const p = String(key || '').split('.').slice(1).join(' ') || String(key || ''); return this.label(p); }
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
