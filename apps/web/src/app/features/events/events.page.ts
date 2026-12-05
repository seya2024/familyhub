/**
 * FamilyHub - apps/web/src/app/features/events/events.page.ts
 * Purpose: events + RSVP + upcoming reminders view.
 */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common'; import { FormsModule } from '@angular/forms'; import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service'; import { FamilyShellComponent } from '../families/family-shell.component';
import { UiService } from '../../core/ui.service';
@Component({ standalone:true, imports:[CommonModule,FormsModule,FamilyShellComponent], template:`
<family-shell [family]="family" [familyId]="familyId"></family-shell>
<div class="grid grid-2"><div class="card"><div class="panel-head"><div><h3>Create event</h3><div class="meta">Plan family gatherings and reminders.</div></div></div><div class="stack">
<input class="input" [(ngModel)]="title" placeholder="Event title"><input class="input" [(ngModel)]="location" placeholder="Location">
<label class="label">Starts</label><input class="input" [(ngModel)]="startAtUtc" type="datetime-local">
<label class="label">Ends</label><input class="input" [(ngModel)]="endAtUtc" type="datetime-local">
<textarea class="input" rows="3" [(ngModel)]="description" placeholder="Description"></textarea>
<button class="btn btn-primary" (click)="create()">Create event</button></div></div>
<div class="card"><div class="panel-head"><div><h3>Upcoming reminders</h3><div class="meta">Events in the next 7 days.</div></div></div>
  <div *ngIf="upcoming.length; else noUp" class="stack"><div *ngFor="let e of upcoming" class="list-item"><div><div style="font-weight:700">⏰ {{e.title}}</div><div class="meta">{{e.startAtUtc | date:'medium'}} · {{e.location || 'No location'}}</div></div><span class="pill">Soon</span></div></div>
  <ng-template #noUp><div class="empty">No upcoming events in the next 7 days.</div></ng-template>
</div></div>
<div class="card" style="margin-top:20px"><div class="panel-head"><div><h3>Family events</h3><div class="meta">All events and RSVPs.</div></div><span class="pill">{{events.length}}</span></div><div class="stack"><div *ngFor="let e of events" class="list-item" style="align-items:flex-start"><div style="flex:1"><div class="row" style="justify-content:space-between"><strong>{{e.title}}</strong><span class="pill">{{e.status}}</span></div>
<div class="meta">{{e.startAtUtc | date:'medium'}} - {{e.endAtUtc | date:'shortTime'}}</div><div class="meta">{{e.location}}</div><p style="margin:8px 0 0 0;color:#475569">{{e.description}}</p>
<div class="row" style="margin-top:8px"><button class="btn btn-secondary" (click)="rsvp(e.id,'going')">Going</button><button class="btn btn-secondary" (click)="rsvp(e.id,'maybe')">Maybe</button><button class="btn btn-secondary" (click)="rsvp(e.id,'declined')">Decline</button></div></div></div>
<div *ngIf="!events.length" class="empty">No events yet.</div></div></div>`})
export class EventsPage implements OnInit {
  familyId=''; family:any; events:any[]=[]; upcoming:any[]=[]; title=''; description=''; location=''; startAtUtc=''; endAtUtc='';
  constructor(private route:ActivatedRoute, private api:ApiService, private ui:UiService){}
  ngOnInit(){this.familyId=this.route.snapshot.paramMap.get('familyId')||''; this.load();}
  load(){
    this.api.get(`/api/v1/families/${this.familyId}`).subscribe(r=>this.family=r);
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/events`).subscribe(r=>{ this.events=r as any[]; const now=Date.now(), week=now+7*86400000; this.upcoming=this.events.filter((e:any)=>{const t=new Date(e.startAtUtc).getTime(); return t>=now && t<=week;}); });
  }
  create(){
    if(!this.title.trim()||!this.startAtUtc||!this.endAtUtc){ this.ui.warn('Missing fields','Title, start, and end are required.'); return; }
    this.api.post(`/api/v1/families/${this.familyId}/events`,{title:this.title,description:this.description,location:this.location,startAtUtc:new Date(this.startAtUtc).toISOString(),endAtUtc:new Date(this.endAtUtc).toISOString()})
      .subscribe({next:()=>{this.title='';this.description='';this.location='';this.startAtUtc='';this.endAtUtc='';this.ui.success('Event created'); this.load();}, error:(e:any)=>this.ui.error('Could not create event', e?.error?.message||'Try again.')});
  }
  rsvp(eventId:string,status:string){
    this.api.post(`/api/v1/events/${eventId}/rsvp`,{status}).subscribe({next:()=>{this.ui.success('RSVP saved','You marked ' + status + '.'); this.load();}, error:(e:any)=>this.ui.error('RSVP failed', e?.error?.message||'Try again.')});
  }
}
