import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { DateInputComponent } from '../../shared/calendar/date-input.component';
import { UiService } from '../../core/ui.service';
import { PoliciesAdminService } from './policies-admin.service';

@Component({ standalone:true, imports:[CommonModule,FormsModule,DateInputComponent], template:`
<div class="card" style="max-width:1200px">
  <div class="panel-head"><div><h2 style="margin:0 0 6px">Policy & Governance</h2><div class="meta">Review policies, record acceptance, and manage versions (admin).</div></div><span class="pill">{{policies.length}} policies</span></div>
  <div class="grid grid-2" style="align-items:start">
    <div class="stack">
      <div *ngFor="let p of policies" class="list-item" style="cursor:pointer;align-items:flex-start" [style.borderColor]="selected?.key===p.key ? '#93C5FD' : ''" [style.background]="selected?.key===p.key ? '#F8FBFF' : '#fff'" (click)="open(p)">
        <div style="flex:1">
          <div class="row" style="justify-content:space-between;align-items:flex-start"><div style="font-weight:700">{{p.title}}</div><span class="pill" [style.background]="accepted(p.key) ? '#ECFDF5' : '#FFF7ED'" [style.color]="accepted(p.key) ? '#166534' : '#9A3412'">{{accepted(p.key) ? 'Accepted' : 'Pending'}}</span></div>
          <div class="meta" style="margin-top:4px">{{p.summary}}</div>
          <div class="meta" style="margin-top:6px">Version {{p.version}} · Effective {{p.effectiveDate | date:'mediumDate'}}</div>
        </div>
      </div>
    </div>
    <div class="stack">
      <div class="card" style="margin:0;background:#FBFDFF">
        <div *ngIf="selected; else pick">
          <div class="panel-head"><div><h3 style="margin:0 0 4px">{{selected.title}}</h3><div class="meta">Version {{selected.version}} · Effective {{selected.effectiveDate | date:'mediumDate'}}</div></div>
            <button class="btn btn-primary" (click)="accept(selected)" [disabled]="accepted(selected.key)">{{accepted(selected.key) ? 'Accepted' : 'Accept policy'}}</button>
          </div>
          <div *ngIf="selected.versions?.length" style="margin-bottom:10px;display:flex;gap:8px;flex-wrap:wrap">
            <span *ngFor="let v of selected.versions" class="pill">v{{v.version}} · {{v.status}}</span>
          </div>
          <pre style="white-space:pre-wrap;word-break:break-word;margin:0;font:13px/1.7 Inter,system-ui,sans-serif;color:#334155;max-height:45vh;overflow:auto;padding:4px 2px">{{selected.content}}</pre>
        </div>
        <ng-template #pick><div class="empty">Select a policy to view its details.</div></ng-template>
      </div>

      <div class="card" style="margin:0" *ngIf="isAdmin()">
        <div class="panel-head"><div><h3 style="margin:0 0 4px">Admin: version management</h3><div class="meta">Create draft versions and publish (published versions are immutable).</div></div></div>
        <div *ngIf="selectedAdmin; else pickAdmin" class="stack">
          <div class="meta">Policy ID: {{selectedAdmin.id}} · Code: {{selectedAdmin.code}}</div>
          <label class="label">New version</label>
          <input class="input" [(ngModel)]="newVersion" placeholder="e.g. 1.1">
          <label class="label">Effective date</label>
          <app-date-input [value]="newEffectiveAt" (valueChange)="newEffectiveAt = $any($event)"></app-date-input>
          <label class="label">Content (markdown)</label>
          <textarea class="input" rows="6" [(ngModel)]="newContent" placeholder="Policy content..."></textarea>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <button class="btn btn-secondary" (click)="createVersion()" [disabled]="saving">{{saving?'Saving...':'Create draft version'}}</button>
          </div>
          <div *ngIf="selectedAdmin.versions?.length" class="stack" style="margin-top:8px">
            <div *ngFor="let v of selectedAdmin.versions" class="list-item">
              <div><div style="font-weight:700">v{{v.version}}</div><div class="meta">{{v.status}} · Effective {{v.effectiveAt | date:'mediumDate'}}</div></div>
              <button class="btn btn-primary" *ngIf="v.status!=='published'" (click)="publish(v)" [disabled]="saving">Publish</button>
              <span class="pill" *ngIf="v.status==='published'">Published</span>
            </div>
          </div>
        </div>
        <ng-template #pickAdmin><div class="empty">Select a policy to manage versions.</div></ng-template>
      </div>

      <div class="card" style="margin:0" *ngIf="isAdmin()">
        <div class="panel-head"><div><h3 style="margin:0 0 4px">Acceptance report</h3><div class="meta">Current published version acceptance counts.</div></div></div>
        <div class="stack">
          <div *ngFor="let r of report" class="list-item"><div><div style="font-weight:700">{{r.title}}</div><div class="meta">v{{r.version}}</div></div><span class="pill">{{r.acceptances}} accepted</span></div>
          <div *ngIf="!report.length" class="empty">No report data.</div>
        </div>
      </div>
    </div>
  </div>
</div>` })
export class PoliciesPage implements OnInit {
  policies:any[]=[]; acceptances:any[]=[]; selected:any=null; selectedAdmin:any=null; report:any[]=[];
  newVersion=''; newEffectiveAt=''; newContent=''; saving=false;
  constructor(private policiesApi:PoliciesAdminService, private ui:UiService, private auth:AuthService){}
  ngOnInit(){ this.load(); }
  isAdmin(){ return !!this.auth.user()?.isPlatformAdmin; }
  load(){
    this.policiesApi.listPublic().subscribe((r:any[])=>{ this.policies=r||[]; if(!this.selected && this.policies.length) this.open(this.policies[0]); });
    this.policiesApi.myAcceptances().subscribe({next:(r:any[])=>this.acceptances=r||[], error:()=>this.acceptances=[]});
    if(this.isAdmin()) this.policiesApi.acceptanceReport().subscribe({next:(r:any[])=>this.report=r||[], error:()=>this.report=[]});
  }
  open(p:any){
    this.policiesApi.getPublic(p.key).subscribe({next:(r:any)=>{ this.selected=r; this.policiesApi.listVersions(p.key).subscribe({next:(v:any[])=>this.selected.versions=v||[], error:()=>this.selected.versions=[]}); this.loadAdmin(p); }, error:(e:any)=>this.ui.error('Could not load policy', e?.error?.message||'Please try again.')});
  }
  loadAdmin(p:any){ if(!this.isAdmin()) return; this.policiesApi.adminList().subscribe({next:(rows:any[])=>{ this.selectedAdmin=(rows||[]).find((x:any)=>x.code===p.key)||null; }, error:()=>{}}); }
  accepted(key:string){ return this.acceptances.some(a=>a.policyKey===key && a.policyVersion === (this.policies.find(p=>p.key===key)?.version)); }
  accept(p:any){ this.policiesApi.accept(p.key).subscribe({next:()=>{ this.ui.success('Policy accepted', p.title + ' accepted.'); this.load(); }, error:(e)=>this.ui.error('Could not record acceptance', (e as any)?.error?.message||'Please try again.')}); }
  createVersion(){
    if(!this.selectedAdmin) return;
    if(!this.newVersion.trim() || !this.newContent.trim()){ this.ui.warn('Missing fields','Version and content are required.'); return; }
    this.saving=true;
    this.policiesApi.createVersion(this.selectedAdmin.id, { version:this.newVersion.trim(), content:this.newContent, effectiveAt:this.newEffectiveAt||undefined, requiresReacceptance:true }).subscribe({next:()=>{ this.ui.success('Draft version created'); this.newVersion=''; this.newEffectiveAt=''; this.newContent=''; this.saving=false; this.load(); this.loadAdmin(this.selectedAdmin); }, error:(e:any)=>{ this.saving=false; this.ui.error('Could not create version', e?.error?.message||'Try again.'); }});
  }
  publish(v:any){ if(!this.selectedAdmin) return; this.saving=true; this.policiesApi.publish(this.selectedAdmin.id, v.id).subscribe({next:()=>{ this.ui.success('Policy version published'); this.saving=false; this.load(); this.loadAdmin(this.selectedAdmin); }, error:(e:any)=>{ this.saving=false; this.ui.error('Could not publish', e?.error?.message||'Try again.'); }}); }
}
