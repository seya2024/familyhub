/**
 * FamilyHub - apps/web/src/app/features/memories/memories.page.ts
 * Purpose: memories list/create + "On this day" highlights.
 */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common'; import { FormsModule } from '@angular/forms'; import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service'; import { FamilyShellComponent } from '../families/family-shell.component';
import { UiService } from '../../core/ui.service';
@Component({ standalone:true, imports:[CommonModule,FormsModule,FamilyShellComponent], template:`
<family-shell [family]="family" [familyId]="familyId"></family-shell>
<div class="grid grid-2">
  <div class="card"><div class="panel-head"><div><h3>Add memory</h3><div class="meta">Save a family story or milestone.</div></div></div>
    <div class="stack"><input class="input" [(ngModel)]="title" placeholder="Title"><input class="input" [(ngModel)]="memoryDate" type="date"><textarea class="input" rows="3" [(ngModel)]="description" placeholder="What happened?"></textarea>
    <button class="btn btn-primary" (click)="create()">Save memory</button></div></div>
  <div class="card"><div class="panel-head"><div><h3>On this day</h3><div class="meta">From this date in past years.</div></div></div>
    <div *ngIf="onThisDay?.memories?.length || onThisDay?.posts?.length; else noneDay" class="stack">
      <div *ngFor="let m of (onThisDay?.memories||[])" class="list-item"><div><div style="font-weight:700">📖 {{m.title}}</div><div class="meta">{{m.memoryDate || m.createdAt | date:'mediumDate'}}</div></div></div>
      <div *ngFor="let p of (onThisDay?.posts||[])" class="list-item"><div><div style="font-weight:700">📝 {{(p.body||'') | slice:0:90}}</div><div class="meta">{{p.createdAt | date:'mediumDate'}}</div></div></div>
    </div>
    <ng-template #noneDay><div class="empty">No “on this day” memories yet.</div></ng-template>
  </div>
</div>
<div class="card" style="margin-top:20px"><div class="panel-head"><div><h3>Family memories</h3><div class="meta">All saved memories.</div></div><span class="pill">{{memories.length}}</span></div>
  <div class="stack"><div *ngFor="let m of memories" class="list-item"><div><strong>{{m.title}}</strong><div class="meta">{{m.memoryDate | date:'longDate'}} · {{m.category}}</div><p style="margin:8px 0 0 0;color:#475569">{{m.description}}</p></div></div>
  <div *ngIf="!memories.length" class="empty">No memories yet.</div></div></div>`})
export class MemoriesPage implements OnInit { familyId=''; family:any; memories:any[]=[]; onThisDay:any=null; title=''; description=''; memoryDate='';
  constructor(private route:ActivatedRoute, private api:ApiService, private ui:UiService){}
  ngOnInit(){this.familyId=this.route.snapshot.paramMap.get('familyId')||''; this.load();}
  load(){this.api.get(`/api/v1/families/${this.familyId}`).subscribe(r=>this.family=r); this.api.get<any[]>(`/api/v1/families/${this.familyId}/memories`).subscribe(r=>this.memories=r as any[]); this.api.get(`/api/v1/families/${this.familyId}/on-this-day`).subscribe({next:r=>this.onThisDay=r,error:()=>{}}); }
  create(){ if(!this.title.trim()) { this.ui.warn('Title required','Enter a memory title.'); return; } this.api.post(`/api/v1/families/${this.familyId}/memories`,{title:this.title,description:this.description,memoryDate:this.memoryDate||undefined}).subscribe({next:()=>{this.title='';this.description='';this.memoryDate='';this.ui.success('Memory saved'); this.load();}, error:(e:any)=>this.ui.error('Could not save memory', e?.error?.message||'Try again.')}); }}
