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
        <h2 style="margin:0 0 6px">Subscription Management</h2>
        <div class="meta">Manage configurable plans (Ethiopia-ready: Telebirr, Bank Transfer, M-Pesa, Dashen Super App). Payment gateway integration is pending.</div>
      </div>
      <div class="row" style="gap:8px">
        <button class="btn btn-secondary" (click)="newPlan()">+ New plan</button>
        <button class="btn btn-primary" (click)="save()" [disabled]="saving">{{saving ? 'Saving...' : 'Save plan'}}</button>
      </div>
    </div>
  </div>

  <div class="grid grid-2" style="align-items:start;gap:16px">
    <div class="card" style="margin:0">
      <div class="panel-head"><div><h3 style="margin:0 0 4px">Plans</h3><div class="meta">Select a plan to edit.</div></div><span class="pill">{{plans.length}}</span></div>
      <div class="stack">
        <div *ngFor="let p of plans" class="list-item" style="cursor:pointer" [style.borderColor]="selected?.id===p.id ? '#93C5FD' : ''" (click)="select(p)">
          <div>
            <div style="font-weight:700">{{p.name}} <span class="meta">({{p.code}})</span></div>
            <div class="meta">{{p.currency}} {{p.monthlyPriceCents/100}} / month · {{p.currency}} {{p.annualPriceCents/100}} / year</div>
          </div>
          <span class="pill">{{p.isActive ? 'Active' : 'Inactive'}}</span>
        </div>
        <div *ngIf="!plans.length" class="empty">No plans yet.</div>
      </div>
    </div>

    <div class="card" style="margin:0">
      <div class="panel-head"><div><h3 style="margin:0 0 4px">{{selected?.id ? 'Edit plan' : 'Create plan'}}</h3><div class="meta">All limits/features are configurable (no hardcoding).</div></div></div>
      <div class="stack">
        <label class="label">Name</label><input class="input" [(ngModel)]="form.name">
        <label class="label">Code</label><input class="input" [(ngModel)]="form.code" placeholder="free / standard / premium">
        <label class="label">Description</label><input class="input" [(ngModel)]="form.description">
        <div class="grid grid-2" style="gap:10px">
          <div><label class="label">Monthly price (cents)</label><input class="input" type="number" [(ngModel)]="form.monthlyPriceCents"></div>
          <div><label class="label">Annual price (cents)</label><input class="input" type="number" [(ngModel)]="form.annualPriceCents"></div>
          <div><label class="label">Currency</label><input class="input" [(ngModel)]="form.currency" placeholder="ETB"></div>
          <div><label class="label">Trial days</label><input class="input" type="number" [(ngModel)]="form.trialDays"></div>
          <div><label class="label">Max members (limit)</label><input class="input" type="number" [(ngModel)]="form.limitsJson.max_family_members"></div>
          <div><label class="label">Storage GB (limit)</label><input class="input" type="number" [(ngModel)]="form.limitsJson.storage_gb"></div>
        </div>
        <label class="label">Status</label>
        <select class="input" [(ngModel)]="form.isActive"><option [ngValue]="true">Active</option><option [ngValue]="false">Inactive</option></select>
      </div>
    </div>
  </div>
</div>
`
})
export class SubscriptionsAdminPage implements OnInit {
  plans:any[]=[]; selected:any=null; saving=false;
  form:any = this.empty();
  constructor(private api:ApiService, private ui:UiService) {}
  ngOnInit(){ this.load(); }
  empty(){ return { code:'', name:'', description:'', monthlyPriceCents:0, annualPriceCents:0, currency:'ETB', trialDays:0, isActive:true, isPublic:true, sortOrder:0, limitsJson:{ max_family_members:10, storage_gb:1 }, features:[] }; }
  load(){ this.api.get<any[]>('/api/v1/admin/subscriptions/plans').subscribe({next:(r)=>{ this.plans=r||[]; if(!this.selected && this.plans.length) this.select(this.plans[0]); }, error:(e)=>this.ui.error('Could not load plans', e?.error?.message||'Try again.')}); }
  select(p:any){ this.selected=p; this.form={ ...this.empty(), ...p, limitsJson:{ ...(p.limitsJson||{}) } }; }
  newPlan(){ this.selected=null; this.form=this.empty(); }
  save(){
    if(!this.form.code || !this.form.name){ this.ui.warn('Missing fields','Code and name are required.'); return; }
    this.saving=true;
    const req = this.selected?.id ? this.api.patch(`/api/v1/admin/subscriptions/plans/${this.selected.id}`, this.form) : this.api.post('/api/v1/admin/subscriptions/plans', this.form);
    req.subscribe({next:(r:any)=>{ this.saving=false; this.ui.success('Plan saved'); this.selected=r; this.load(); }, error:(e:any)=>{ this.saving=false; this.ui.error('Could not save plan', e?.error?.message||'Try again.'); }});
  }
}
