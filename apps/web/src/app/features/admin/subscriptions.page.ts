import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { UiService } from '../../core/ui.service';

type Plan = { code:string; name:string; description:string; priceCents:number; currency:string; interval:string; isActive:boolean; limitsJson:{ members:number; storageGb:number } };

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="card" style="max-width:1100px">
  <div class="panel-head">
    <div>
      <h2 style="margin:0 0 6px">Subscription Management</h2>
      <div class="meta">Configure family space subscription plans used during family creation.</div>
    </div>
    <div class="row" style="gap:8px">
      <button class="btn btn-secondary" (click)="addPlan()">+ Add plan</button>
      <button class="btn btn-primary" (click)="save()" [disabled]="saving">{{saving ? 'Saving...' : 'Save changes'}}</button>
    </div>
  </div>

  <div class="stack">
    <div *ngFor="let p of plans; let i = index" class="card" style="margin:0;box-shadow:none;border:1px solid #e5e7eb">
      <div class="panel-head" style="margin-bottom:10px">
        <div style="display:flex;gap:10px;align-items:center">
          <span class="pill" [style.background]="p.isActive ? '#ECFDF5' : '#FEF2F2'" [style.color]="p.isActive ? '#166534' : '#991B1B'">{{p.isActive ? 'Active' : 'Inactive'}}</span>
          <strong>{{p.name || 'New plan'}}</strong>
          <span class="meta">{{p.code || 'no-code'}}</span>
        </div>
        <div class="row" style="gap:8px">
          <button class="btn btn-secondary" (click)="move(i,-1)" [disabled]="i===0">Up</button>
          <button class="btn btn-secondary" (click)="move(i,1)" [disabled]="i===plans.length-1">Down</button>
          <button class="btn" style="color:#B91C1C;background:#FEF2F2" (click)="remove(i)">Remove</button>
        </div>
      </div>

      <div class="grid grid-2" style="gap:12px">
        <div><label class="label">Plan name</label><input class="input" [(ngModel)]="p.name" placeholder="Family Plus"></div>
        <div><label class="label">Code (unique)</label><input class="input" [(ngModel)]="p.code" placeholder="family_plus"></div>
        <div style="grid-column:1/-1"><label class="label">Description</label><input class="input" [(ngModel)]="p.description" placeholder="Short description"></div>
        <div><label class="label">Price (cents)</label><input class="input" type="number" min="0" [(ngModel)]="p.priceCents"></div>
        <div><label class="label">Currency</label><input class="input" [(ngModel)]="p.currency" placeholder="USD"></div>
        <div><label class="label">Billing interval</label>
          <select class="input" [(ngModel)]="p.interval">
            <option value="month">Monthly</option>
            <option value="year">Yearly</option>
          </select>
        </div>
        <div><label class="label">Status</label>
          <select class="input" [(ngModel)]="p.isActive">
            <option [ngValue]="true">Active</option>
            <option [ngValue]="false">Inactive</option>
          </select>
        </div>
        <div><label class="label">Member limit</label><input class="input" type="number" min="1" [(ngModel)]="p.limitsJson.members"></div>
        <div><label class="label">Storage limit (GB)</label><input class="input" type="number" min="1" [(ngModel)]="p.limitsJson.storageGb"></div>
      </div>
      <div class="meta" style="margin-top:10px">Price preview: {{priceLabel(p)}}</div>
    </div>

    <div *ngIf="!plans.length" class="empty">No plans configured. Add a plan to get started.</div>
  </div>
</div>
`
})
export class SubscriptionsPage implements OnInit {
  plans: Plan[] = [];
  saving = false;
  constructor(private api: ApiService, private ui: UiService) {}

  ngOnInit() { this.load(); }

  load() {
    this.api.get<{items:any[]}>('/api/v1/lookups/subscription-plans').subscribe({
      next: (r) => this.plans = (r?.items || []).map((p: any) => this.normalize(p)),
      error: (e) => this.ui.error('Could not load plans', e?.error?.message || 'Please try again.')
    });
  }

  normalize(p: any): Plan {
    return {
      code: String(p?.code || '').trim(),
      name: String(p?.name || '').trim(),
      description: String(p?.description || '').trim(),
      priceCents: Number.isFinite(Number(p?.priceCents)) ? Number(p.priceCents) : 0,
      currency: String(p?.currency || 'USD').trim().toUpperCase(),
      interval: p?.interval === 'year' ? 'year' : 'month',
      isActive: p?.isActive !== false,
      limitsJson: {
        members: Math.max(1, Number(p?.limitsJson?.members || 10)),
        storageGb: Math.max(1, Number(p?.limitsJson?.storageGb || 1)),
      }
    };
  }

  addPlan() {
    this.plans.push(this.normalize({ code:'new_plan', name:'New Plan', description:'', priceCents:0, currency:'USD', interval:'month', isActive:true, limitsJson:{members:10, storageGb:1} }));
  }
  remove(i: number) { this.plans.splice(i, 1); }
  move(i: number, dir: -1|1) { const j = i + dir; if (j < 0 || j >= this.plans.length) return; const t = this.plans[i]; this.plans[i] = this.plans[j]; this.plans[j] = t; }

  priceLabel(p: Plan) {
    const amount = (Number(p.priceCents || 0) / 100).toFixed(2);
    return p.priceCents === 0 ? 'Free' : (p.currency || 'USD') + ' ' + amount + ' / ' + (p.interval || 'month');
  }

  save() {
    const cleaned = this.plans.map(p => this.normalize(p)).filter(p => p.code && p.name);
    const codes = new Set<string>();
    for (const p of cleaned) { if (codes.has(p.code)) { this.ui.warn('Duplicate code', 'Each plan code must be unique: ' + p.code); return; } codes.add(p.code); }
    if (!cleaned.length) { this.ui.warn('No plans', 'Add at least one valid plan.'); return; }
    this.saving = true;
    this.api.put('/api/v1/lookups/subscription-plans', { items: cleaned }).subscribe({
      next: (r: any) => { this.saving = false; this.plans = (r?.items || cleaned).map((p:any)=>this.normalize(p)); this.ui.success('Subscription plans saved'); },
      error: (e) => { this.saving = false; this.ui.error('Could not save plans', e?.error?.message || 'Please try again.'); }
    });
  }
}
