import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { UiService } from '../../core/ui.service';
import { FamilyShellComponent } from '../families/family-shell.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, FamilyShellComponent],
  template: `
<family-shell [family]="family" [familyId]="familyId"></family-shell>
<div class="stack" style="gap:16px">
  <div class="card" style="margin:0">
    <div class="panel-head">
      <div>
        <h2 style="margin:0 0 6px;font-size:22px">Subscription</h2>
        <div class="meta">Manage this family space plan, billing cycle, and invoices. Only the family space owner is billed; invited members are not charged.</div>
      </div>
      <span class="pill">{{cap(subscription?.status || 'No Subscription')}}</span>
    </div>
  </div>

  <div class="grid grid-2" style="gap:16px;align-items:start">
    <div class="card" style="margin:0">
      <div class="panel-head"><div><h3 style="margin:0 0 4px;font-size:16px">Current plan</h3><div class="meta">Applies to the whole family space.</div></div></div>
      <div *ngIf="subscription; else noSub" class="stack">
        <div class="list-item"><div><div style="font-weight:600;font-size:14px">{{subscription.plan?.name}}</div><div class="meta">{{subscription.plan?.description}}</div></div><span class="pill">{{cap(subscription.billingInterval)}}</span></div>
        <div class="grid grid-2" style="gap:10px">
          <div class="list-item"><div><div class="meta">Status</div><div style="font-weight:600;font-size:14px">{{cap(subscription.status)}}</div></div></div>
          <div class="list-item"><div><div class="meta">Next billing</div><div style="font-weight:600;font-size:14px">{{(subscription.nextBillingDate | date:'mediumDate') || '—'}}</div></div></div>
          <div class="list-item"><div><div class="meta">Period end</div><div style="font-weight:600;font-size:14px">{{(subscription.currentPeriodEnd | date:'mediumDate') || '—'}}</div></div></div>
          <div class="list-item"><div><div class="meta">Provider</div><div style="font-weight:600;font-size:14px">{{subscription.provider || 'manual'}}</div></div></div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn-secondary" (click)="cancel()" [disabled]="working">Cancel subscription</button>
          <button class="btn btn-primary" (click)="reactivate()" [disabled]="working">Reactivate</button>
        </div>
      </div>
      <ng-template #noSub><div class="empty">No subscription selected yet. Choose a plan.</div></ng-template>
    </div>

    <div class="card" style="margin:0">
      <div class="panel-head"><div><h3 style="margin:0 0 4px;font-size:16px">Choose a plan</h3><div class="meta">Owner can select/change plan (payment integration pending).</div></div></div>
      <div class="stack">
        <label class="label">Plan</label>
        <select class="input" [(ngModel)]="selectedPlanId"><option *ngFor="let p of plans" [value]="p.id">{{p.name}} — {{p.currency}} {{(p.monthlyPriceCents||0)/100}}/mo</option></select>
        <label class="label">Billing interval</label>
        <select class="input" [(ngModel)]="billingInterval"><option value="monthly">Monthly</option><option value="annual">Annual</option></select>
        <label class="label">Payment method</label>
        <select class="input" [(ngModel)]="provider">
          <option value="telebirr">Telebirr</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="mpesa">M-Pesa</option>
          <option value="dashen_super_app">Dashen Super App</option>
          <option value="manual">Manual</option>
        </select>
        <button class="btn btn-primary" (click)="subscribe()" [disabled]="working || !selectedPlanId">{{working ? 'Processing...' : 'Subscribe / Change plan'}}</button>
        <div class="meta">Real payment gateway checkout is pending; this creates a subscription record and pending invoice/payment.</div>
      </div>
    </div>
  </div>

  <div class="card" style="margin:0">
    <div class="panel-head"><div><h3 style="margin:0 0 4px;font-size:16px">Invoices</h3><div class="meta">Billing records for this family space.</div></div></div>
    <div class="stack">
      <div *ngFor="let inv of invoices" class="list-item">
        <div><div style="font-weight:600;font-size:14px">{{inv.invoiceNumber}}</div><div class="meta">{{cap(inv.status)}} · {{inv.currency}} {{(inv.totalCents||0)/100}} · Due {{(inv.dueAt|date:'mediumDate') || '—'}}</div></div>
        <span class="pill">{{cap(inv.status)}}</span>
      </div>
      <div *ngIf="!invoices.length" class="empty">No invoices yet.</div>
    </div>
  </div>
</div>
`
})
export class FamilySubscriptionPage implements OnInit {
  familyId=''; family:any; plans:any[]=[]; subscription:any=null; invoices:any[]=[];
  selectedPlanId=''; billingInterval:'monthly'|'annual'='monthly'; provider='telebirr'; working=false;
  cap(v:any){ return String(v||'').replace(/[_-]/g,' ').replace(/\b\w/g,(m:string)=>m.toUpperCase()); }
  constructor(private route:ActivatedRoute, private api:ApiService, private ui:UiService){}
  ngOnInit(){ this.familyId=this.route.snapshot.paramMap.get('familyId')||''; this.load(); }
  load(){
    this.api.get(`/api/v1/families/${this.familyId}`).subscribe({next:(r)=>this.family=r});
    this.api.get<any[]>('/api/v1/subscriptions/plans').subscribe({next:(r)=>{ this.plans=r||[]; if(!this.selectedPlanId && this.plans[0]) this.selectedPlanId=this.plans[0].id; }});
    this.api.get<any>(`/api/v1/families/${this.familyId}/subscription`).subscribe({next:(r)=>this.subscription=r, error:()=>this.subscription=null});
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/invoices`).subscribe({next:(r)=>this.invoices=r||[], error:()=>this.invoices=[]});
  }
  subscribe(){ if(!this.selectedPlanId) return; this.working=true; this.api.post(`/api/v1/families/${this.familyId}/subscriptions`, { planId:this.selectedPlanId, billingInterval:this.billingInterval, provider:this.provider }).subscribe({next:()=>{ this.working=false; this.ui.success('Subscription updated'); this.load(); }, error:(e:any)=>{ this.working=false; this.ui.error('Could not update subscription', e?.error?.message||'Try again.'); }}); }
  cancel(){ this.working=true; this.api.post(`/api/v1/families/${this.familyId}/subscription/cancel`,{}).subscribe({next:()=>{ this.working=false; this.ui.success('Subscription canceled'); this.load(); }, error:(e:any)=>{ this.working=false; this.ui.error('Could not cancel', e?.error?.message||'Try again.'); }}); }
  reactivate(){ this.working=true; this.api.post(`/api/v1/families/${this.familyId}/subscription/reactivate`,{}).subscribe({next:()=>{ this.working=false; this.ui.success('Subscription reactivated'); this.load(); }, error:(e:any)=>{ this.working=false; this.ui.error('Could not reactivate', e?.error?.message||'Try again.'); }}); }
}
