import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { UiService } from '../../core/ui.service';

@Component({ standalone:true, imports:[CommonModule], template:`
<div style="max-width:980px;margin:32px auto;padding:0 16px">
  <div class="card">
    <div class="panel-head"><div><h2 style="margin:0 0 6px">Review and accept required policies</h2><div class="meta">Before continuing, please review and accept the required FamilyHub policies. We never accept policies on your behalf.</div></div><span class="pill">{{outstanding.length}} pending</span></div>
    <div *ngIf="!outstanding.length" class="empty">All required policies are accepted. <button class="btn btn-primary" style="margin-left:10px" (click)="continue()">Continue</button></div>
    <div class="stack" *ngIf="outstanding.length">
      <div *ngFor="let p of outstanding" class="list-item" style="align-items:flex-start">
        <div style="flex:1"><div style="font-weight:700">{{p.title}}</div><div class="meta">Version {{p.version}} · Required</div></div>
        <div class="row" style="gap:8px">
          <button class="btn btn-secondary" (click)="view(p)">View</button>
          <button class="btn btn-primary" (click)="accept(p)">Accept</button>
        </div>
      </div>
    </div>
    <div *ngIf="selected" class="card" style="margin-top:16px;background:#FBFDFF">
      <div class="panel-head"><div><h3 style="margin:0">{{selected.title}}</h3><div class="meta">Version {{selected.version}}</div></div></div>
      <pre style="white-space:pre-wrap;word-break:break-word;margin:0;font:13px/1.7 Inter,system-ui,sans-serif;color:#334155;max-height:45vh;overflow:auto">{{selected.content}}</pre>
    </div>
  </div>
</div>` })
export class PolicyAcceptPage implements OnInit {
  outstanding:any[]=[]; selected:any=null;
  constructor(private api:ApiService, private ui:UiService, private router:Router){}
  ngOnInit(){ this.load(); }
  load(){ this.api.get<any>('/api/v1/users/me/policy-status').subscribe({next:s=>{ this.outstanding=s?.outstanding||[]; if(!this.outstanding.length) this.router.navigateByUrl('/welcome'); }, error:()=>{}}); }
  view(p:any){ this.api.get<any>(`/api/v1/policies/${p.key}`).subscribe(r=>this.selected=r); }
  accept(p:any){ this.api.post(`/api/v1/policies/${p.key}/accept`,{}).subscribe({next:()=>{ this.ui.success('Policy accepted', p.title+' accepted.'); this.load(); }, error:(e)=>this.ui.error('Could not accept policy', e?.error?.message||'Please try again.')}); }
  continue(){ this.router.navigateByUrl('/welcome'); }
}
