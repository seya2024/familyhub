import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { UiService } from '../../core/ui.service';

@Component({ standalone:true, imports:[CommonModule], template:`
<div class="card" style="max-width:1100px">
  <div class="panel-head"><div><h2 style="margin:0 0 6px">Applicable Policies & Governance</h2><div class="meta">Review FamilyHub policy documents, versions, and record your acceptance.</div></div><span class="pill">{{policies.length}} policies</span></div>
  <div class="grid grid-2" style="align-items:start">
    <div class="stack">
      <div *ngFor="let p of policies" class="list-item" style="cursor:pointer;align-items:flex-start" [style.borderColor]="selected?.key===p.key ? '#93C5FD' : ''" [style.background]="selected?.key===p.key ? '#F8FBFF' : '#fff'" (click)="open(p)">
        <div style="flex:1">
          <div class="row" style="justify-content:space-between;align-items:flex-start"><div style="font-weight:700">{{p.title}}</div><span class="pill" [style.background]="accepted(p.key) ? '#ECFDF5' : '#FFF7ED'" [style.color]="accepted(p.key) ? '#166534' : '#9A3412'">{{accepted(p.key) ? 'Accepted' : 'Pending'}}</span></div>
          <div class="meta" style="margin-top:4px">{{p.summary}}</div>
          <div class="meta" style="margin-top:6px">Version {{p.version}} · Effective {{p.effectiveDate}}</div>
        </div>
      </div>
      <div *ngIf="!policies.length" class="empty">No policies available.</div>
    </div>
    <div class="card" style="margin:0;background:#FBFDFF">
      <div *ngIf="selected; else pick">
        <div class="panel-head"><div><h3 style="margin:0 0 4px">{{selected.title}}</h3><div class="meta">Version {{selected.version}} · Effective {{selected.effectiveDate}}</div></div>
          <button class="btn btn-primary" (click)="accept(selected)" [disabled]="accepted(selected.key)">{{accepted(selected.key) ? 'Accepted' : 'Accept policy'}}</button>
        </div>
        <div *ngIf="selected.versions?.length" style="margin-bottom:10px;display:flex;gap:8px;flex-wrap:wrap">
          <span *ngFor="let v of selected.versions" class="pill">v{{v.version}} · {{v.status}}</span>
        </div>
        <pre style="white-space:pre-wrap;word-break:break-word;margin:0;font:13px/1.7 Inter,system-ui,sans-serif;color:#334155;max-height:55vh;overflow:auto;padding:4px 2px">{{selected.content}}</pre>
      </div>
      <ng-template #pick><div class="empty">Select a policy to view its details.</div></ng-template>
    </div>
  </div>
</div>` })
export class PoliciesPage implements OnInit {
  policies:any[]=[]; acceptances:any[]=[]; selected:any=null;
  constructor(private api:ApiService, private ui:UiService){}
  ngOnInit(){ this.load(); }
  load(){
    this.api.get<any[]>('/api/v1/policies').subscribe(r=>{ this.policies=r||[]; if(!this.selected && this.policies.length) this.open(this.policies[0]); });
    this.api.get<any[]>('/api/v1/policies/acceptances/me').subscribe({next:r=>this.acceptances=r||[], error:()=>this.acceptances=[]});
  }
  open(p:any){ this.api.get<any>(`/api/v1/policies/${p.key}`).subscribe({next:r=>{ this.selected=r; this.api.get<any[]>(`/api/v1/policies/${p.key}/versions`).subscribe({next:v=>this.selected.versions=v||[], error:()=>this.selected.versions=[]}); }, error:(e)=>this.ui.error('Could not load policy', e?.error?.message||'Please try again.')}); }
  accepted(key:string){ return this.acceptances.some(a=>a.policyKey===key && a.policyVersion === (this.policies.find(p=>p.key===key)?.version)); }
  accept(p:any){ this.api.post(`/api/v1/policies/${p.key}/accept`,{}).subscribe({next:()=>{ this.ui.success('Policy accepted', p.title + ' accepted.'); this.load(); }, error:(e)=>this.ui.error('Could not record acceptance', e?.error?.message||'Please try again.')}); }
}
