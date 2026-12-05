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
        <h2 style="margin:0 0 2px;font-size:18px">Subscription Management</h2>
        <div class="meta">Manage plans and subscription records (standalone). Payment providers: Telebirr, Bank Transfer, M-Pesa, Dashen Super App (integration pending).</div>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn btn-secondary" (click)="newPlan()">+ New plan</button>
        <button class="btn btn-primary" (click)="save()" [disabled]="saving">{{saving ? 'Saving...' : 'Save plan'}}</button>
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:4px">
      <button class="btn" [class.btn-primary]="tab==='plans'" [class.btn-secondary]="tab!=='plans'" (click)="tab='plans'" style="border-radius:999px;padding:5px 10px;font-size:12px">Plans</button>
      <button class="btn" [class.btn-primary]="tab==='overview'" [class.btn-secondary]="tab!=='overview'" (click)="tab='overview'; loadOverview()" style="border-radius:999px;padding:5px 10px;font-size:12px">Overview</button>
    </div>
  </div>

  <ng-container *ngIf="tab==='plans'">
    <div class="grid grid-2" style="align-items:start;gap:16px">
      <div class="card" style="margin:0;padding:14px">
        <div class="panel-head"><div><h3 style="margin:0 0 2px;font-size:15px">Plans</h3><div class="meta">Select a plan to edit.</div></div><span class="pill">{{plans.length}}</span></div>
        <div class="stack">
          <div *ngFor="let p of plans" class="list-item" style="cursor:pointer;align-items:flex-start" [style.borderColor]="selected?.id===p.id ? '#93C5FD' : ''" [style.background]="selected?.id===p.id ? '#F8FBFF' : '#fff'" (click)="select(p)">
            <div>
              <div style="font-weight:600;font-size:14px">{{p.name}} <span class="meta">({{p.code}})</span></div>
              <div class="meta" style="margin-top:4px">{{p.currency}} {{(p.monthlyPriceCents||0)/100}} / month · {{p.currency}} {{(p.annualPriceCents||0)/100}} / year</div>
              <div class="meta" style="margin-top:4px">Trial: {{p.trialDays||0}} days · Members: {{p.limitsJson?.max_family_members ?? '-'}} · Storage: {{p.limitsJson?.storage_gb ?? '-'}} GB</div>
            </div>
            <span class="pill" [style.background]="p.isActive ? '#ECFDF5' : '#FEF2F2'" [style.color]="p.isActive ? '#166534' : '#991B1B'">{{p.isActive ? 'Active' : 'Inactive'}}</span>
          </div>
          <div *ngIf="!plans.length" class="empty">No plans yet. Create one.</div>
        </div>
      </div>

      <div class="card" style="margin:0;padding:14px">
        <div class="panel-head"><div><h3 style="margin:0 0 2px;font-size:15px">{{selected?.id ? 'Edit plan' : 'Create plan'}}</h3><div class="meta">Configurable plan details and limits.</div></div></div>
        <div class="stack">
          <div class="grid grid-2" style="gap:10px">
            <div><label class="label">Name</label><input class="input" [(ngModel)]="form.name"></div>
            <div><label class="label">Code</label><input class="input" [(ngModel)]="form.code" placeholder="free / standard / premium"></div>
          </div>
          <div><label class="label">Description</label><input class="input" [(ngModel)]="form.description"></div>
          <div class="grid grid-2" style="gap:10px">
            <div><label class="label">Monthly price (cents)</label><input class="input" type="number" [(ngModel)]="form.monthlyPriceCents"></div>
            <div><label class="label">Annual price (cents)</label><input class="input" type="number" [(ngModel)]="form.annualPriceCents"></div>
            <div><label class="label">Currency</label><input class="input" [(ngModel)]="form.currency" placeholder="ETB"></div>
            <div><label class="label">Trial days</label><input class="input" type="number" [(ngModel)]="form.trialDays"></div>
            <div><label class="label">Max members</label><input class="input" type="number" [(ngModel)]="form.limitsJson.max_family_members"></div>
            <div><label class="label">Storage (GB)</label><input class="input" type="number" [(ngModel)]="form.limitsJson.storage_gb"></div>
          </div>
          <div class="grid grid-2" style="gap:10px">
            <div><label class="label">Status</label><select class="input" [(ngModel)]="form.isActive"><option [ngValue]="true">Active</option><option [ngValue]="false">Inactive</option></select></div>
            <div><label class="label">Public</label><select class="input" [(ngModel)]="form.isPublic"><option [ngValue]="true">Public</option><option [ngValue]="false">Private</option></select></div>
          </div>
        </div>
      </div>
    </div>
  </ng-container>

  <ng-container *ngIf="tab==='overview'">
    <div class="grid grid-2" style="gap:16px">
      <div class="card" style="margin:0;padding:14px"><div class="panel-head"><div><h3 style="margin:0 0 2px;font-size:15px">Overview</h3><div class="meta">Subscription module summary.</div></div></div>
        <div class="stack" *ngIf="overview; else noOv">
          <div class="list-item"><div><div style="font-weight:600;font-size:14px">Plans</div><div class="meta">Configured plans</div></div><span class="pill">{{overview.plans}}</span></div>
          <div class="list-item"><div><div style="font-weight:600;font-size:14px">Payments</div><div class="meta">Payment records</div></div><span class="pill">{{overview.payments}}</span></div>
          <div class="list-item"><div><div style="font-weight:600;font-size:14px">Invoices</div><div class="meta">Invoice records</div></div><span class="pill">{{overview.invoices}}</span></div>
        </div>
        <ng-template #noOv><div class="empty">No overview data.</div></ng-template>
      </div>
      <div class="card" style="margin:0;padding:14px"><div class="panel-head"><div><h3 style="margin:0 0 2px;font-size:15px">Supported providers (pending integration)</h3><div class="meta">Ethiopia-ready provider codes.</div></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="pill" *ngFor="let p of (overview?.supportedProviders || ['telebirr','bank_transfer','mpesa','dashen_super_app','manual'])">{{cap(p)}}</span>
        </div>
      </div>
    </div>
  </ng-container>
</div>
`
})
export class SubscriptionsAdminPage implements OnInit {
  tab: 'plans' | 'overview' = 'plans';
  plans:any[]=[]; selected:any=null; saving=false; overview:any=null;
  form:any = this.empty();
  cap(v:any){ return String(v||'').replace(/[_-]/g,' ').replace(/\b\w/g,(m:string)=>m.toUpperCase()); }
  constructor(private api:ApiService, private ui:UiService) {}
  ngOnInit(){ this.load(); }
  empty(){ return { code:'', name:'', description:'', monthlyPriceCents:0, annualPriceCents:0, currency:'ETB', trialDays:0, isActive:true, isPublic:true, sortOrder:0, limitsJson:{ max_family_members:10, storage_gb:1 }, features:[] }; }
  load(){ this.api.get<any[]>('/api/v1/admin/subscriptions/plans').subscribe({next:(r)=>{ this.plans=r||[]; if(!this.selected && this.plans.length) this.select(this.plans[0]); }, error:(e)=>this.ui.error('Could not load plans', e?.error?.message||'Try again.')}); }
  loadOverview(){ this.api.get<any>('/api/v1/admin/subscriptions/overview').subscribe({next:(r)=>this.overview=r, error:()=>this.overview=null}); }
  select(p:any){ this.selected=p; this.form={ ...this.empty(), ...p, limitsJson:{ max_family_members:10, storage_gb:1, ...(p.limitsJson||{}) } }; }
  newPlan(){ this.selected=null; this.form=this.empty(); }
  save(){
    if(!this.form.code || !this.form.name){ this.ui.warn('Missing fields','Code and name are required.'); return; }
    this.saving=true;
    const req = this.selected?.id ? this.api.patch(`/api/v1/admin/subscriptions/plans/${this.selected.id}`, this.form) : this.api.post('/api/v1/admin/subscriptions/plans', this.form);
    req.subscribe({next:(r:any)=>{ this.saving=false; this.ui.success('Plan saved'); this.selected=r; this.load(); }, error:(e:any)=>{ this.saving=false; this.ui.error('Could not save plan', e?.error?.message||'Try again.'); }});
  }
}
