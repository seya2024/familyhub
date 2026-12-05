/**
 * FamilyHub - apps/web/src/app/features/events/events.page.ts
 * Purpose: events + RSVP + upcoming reminders view, including upcoming member birthdays.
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
  <div *ngIf="upcoming.length; else noUp" class="stack"><div *ngFor="let e of upcoming" class="list-item"><div><div style="font-weight:700">? {{e.title}}</div><div class="meta">{{e.startAtUtc | date:'medium'}} � {{e.location || 'No location'}}</div></div><span class="pill">Soon</span></div></div>
  <ng-template #noUp><div class="empty">No upcoming events in the next 7 days.</div></ng-template>
</div></div>

<div class="card" style="margin-top:20px"><div class="panel-head"><div><h3 style="display:flex;align-items:center;gap:8px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 2v9"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 2h.01"/><path d="M17 4h.01"/></svg> Upcoming birthdays</h3><div class="meta">Family member birthdays coming up in the next 30 days.</div></div><span class="pill">{{birthdays.length}}</span></div>
  <div *ngIf="birthdays.length; else noBday" class="stack"><div *ngFor="let b of birthdays" class="list-item" [style.background]="b.daysUntil===0 ? '#FFFBEB' : '#fff'" [style.borderColor]="b.daysUntil===0 ? '#FDE68A' : ''">
    <div style="display:flex;align-items:center;gap:12px"><div style="width:38px;height:38px;border-radius:12px;background:#EEF4FF;color:var(--primary);display:flex;align-items:center;justify-content:center;font-weight:800">{{(b.name||'?').slice(0,1)}}</div>
      <div><div style="font-weight:700">{{b.name}}</div><div class="meta">{{b.dateLabel}} <span *ngIf="b.turning">· Turning {{b.turning}}</span></div></div>
    </div>
    <span class="pill" [style.background]="b.daysUntil===0 ? '#FEF3C7' : ''" [style.color]="b.daysUntil===0 ? '#92400E' : ''">{{b.daysUntil===0 ? 'Today' : (b.daysUntil===1 ? 'Tomorrow' : 'In ' + b.daysUntil + ' days')}}</span>
  </div></div>
  <ng-template #noBday><div class="empty">No upcoming birthdays in the next 30 days.</div></ng-template>
</div>

<div class="card" style="margin-top:20px"><div class="panel-head"><div><h3>Family events</h3><div class="meta">All events and RSVPs.</div></div><span class="pill">{{events.length}}</span></div><div class="stack"><div *ngFor="let e of events" class="list-item" style="align-items:flex-start"><div style="flex:1"><div class="row" style="justify-content:space-between"><strong>{{e.title}}</strong><span class="pill">{{e.status}}</span></div>
<div class="meta">{{e.startAtUtc | date:'medium'}} - {{e.endAtUtc | date:'shortTime'}}</div><div class="meta">{{e.location}}</div><p style="margin:8px 0 0 0;color:#475569">{{e.description}}</p>
<div class="row" style="margin-top:8px"><button class="btn btn-secondary" (click)="rsvp(e.id,'going')">Going</button><button class="btn btn-secondary" (click)="rsvp(e.id,'maybe')">Maybe</button><button class="btn btn-secondary" (click)="rsvp(e.id,'declined')">Decline</button></div></div></div>
<div *ngIf="!events.length" class="empty">No events yet.</div></div></div>`})
export class EventsPage implements OnInit {
  familyId=''; family:any; events:any[]=[]; upcoming:any[]=[]; birthdays:any[]=[]; title=''; description=''; location=''; startAtUtc=''; endAtUtc='';
  constructor(private route:ActivatedRoute, private api:ApiService, private ui:UiService){}
  ngOnInit(){this.familyId=this.route.snapshot.paramMap.get('familyId')||''; this.load();}
  load(){
    this.api.get(`/api/v1/families/${this.familyId}`).subscribe(r=>this.family=r);
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/events`).subscribe(r=>{ this.events=r as any[]; const now=Date.now(), week=now+7*86400000; this.upcoming=this.events.filter((e:any)=>{const t=new Date(e.startAtUtc).getTime(); return t>=now && t<=week;}); });
    this.loadBirthdays();
  }
  /** Builds upcoming birthday notifications from family member profiles (next 30 days). */
  loadBirthdays(){
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/members`).subscribe(r=>{
      const members = (r as any[]) || [];
      const today = new Date(); today.setHours(0,0,0,0);
      const out:any[] = [];
      for(const m of members){
        const dobRaw = m?.user?.profile?.dateOfBirth;
        if(!dobRaw) continue;
        const dob = new Date(dobRaw);
        if(Number.isNaN(dob.getTime())) continue;
        let next = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
        if(next < today) next = new Date(today.getFullYear()+1, dob.getMonth(), dob.getDate());
        const daysUntil = Math.round((next.getTime() - today.getTime()) / 86400000);
        if(daysUntil > 30) continue;
        const name = m?.user?.profile?.displayName || m?.user?.email || 'Family member';
        const turning = next.getFullYear() - dob.getFullYear();
        const dateLabel = next.toLocaleDateString(undefined, { month:'long', day:'numeric' });
        out.push({ name, daysUntil, turning: turning > 0 ? turning : null, dateLabel });
      }
      out.sort((a,b)=>a.daysUntil-b.daysUntil || a.name.localeCompare(b.name));
      this.birthdays = out;
    });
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
