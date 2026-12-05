/**
 * FamilyHub - apps/web/src/app/features/messaging/messaging.page.ts
 * Purpose: family conversations/messages with lightweight polling for near-real-time updates.
 */
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common'; import { FormsModule } from '@angular/forms'; import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service'; import { FamilyShellComponent } from '../families/family-shell.component';
import { UiService } from '../../core/ui.service';
@Component({ standalone:true, imports:[CommonModule,FormsModule,FamilyShellComponent], template:`
<family-shell [family]="family" [familyId]="familyId"></family-shell>
<div class="grid grid-2"><div class="card"><div class="panel-head"><div><h3>Conversations</h3><div class="meta">Family messages.</div></div></div><div class="stack">
<div *ngFor="let c of conversations" class="list-item" style="cursor:pointer" (click)="open(c.id)"><div><strong>{{c.title || c.type}}</strong><div class="meta">{{c.messages?.[0]?.body || 'No messages yet'}}</div></div><span class="pill" *ngIf="selectedId===c.id">Open</span></div>
<div *ngIf="!conversations.length" class="empty">No conversations yet.</div>
</div></div>
<div class="card"><div class="panel-head"><div><h3>Messages</h3><div class="meta">Updates refresh automatically.</div></div></div><div *ngIf="!selectedId" class="empty">Select a conversation.</div>
<div class="stack" *ngIf="selectedId">
  <div style="max-height:360px;overflow:auto;display:grid;gap:8px">
    <div *ngFor="let m of messages" class="card" style="padding:10px;box-shadow:none"><div class="meta" style="font-size:12px">{{m.sender?.user?.profile?.displayName || 'Member'}} · {{m.createdAt | date:'short'}}</div><div>{{m.body}}</div></div>
  </div>
  <div class="row"><input class="input" [(ngModel)]="draft" placeholder="Write a message" style="flex:1" (keydown.enter)="send()"><button class="btn btn-primary" (click)="send()" [disabled]="sending">{{sending?'Sending...':'Send'}}</button></div>
</div></div></div>`})
export class MessagingPage implements OnInit, OnDestroy {
  familyId=''; family:any; conversations:any[]=[]; messages:any[]=[]; selectedId=''; draft=''; sending=false; poll:any;
  constructor(private route:ActivatedRoute, private api:ApiService, private ui:UiService){}
  ngOnInit(){this.familyId=this.route.snapshot.paramMap.get('familyId')||''; this.load(); this.poll=setInterval(()=>{ if(this.selectedId) this.refreshMessages(); }, 4000); }
  ngOnDestroy(){ if(this.poll) clearInterval(this.poll); }
  load(){this.api.get(`/api/v1/families/${this.familyId}`).subscribe(r=>this.family=r); this.api.get<any[]>(`/api/v1/families/${this.familyId}/conversations`).subscribe(r=>this.conversations=r as any[]);} 
  open(id:string){ this.selectedId=id; this.refreshMessages(); }
  refreshMessages(){ if(!this.selectedId) return; this.api.get<any[]>(`/api/v1/conversations/${this.selectedId}/messages`).subscribe(r=>this.messages=r as any[]); }
  send(){ if(!this.draft.trim()||!this.selectedId||this.sending) return; this.sending=true; const body=this.draft; this.api.post(`/api/v1/conversations/${this.selectedId}/messages`,{body}).subscribe({next:()=>{ this.draft=''; this.sending=false; this.refreshMessages(); this.load(); }, error:(e:any)=>{ this.sending=false; this.ui.error('Message failed', e?.error?.message||'Could not send.'); }}); }
}
