import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { FamilyShellComponent } from './family-shell.component';

@Component({
  standalone: true,
  imports: [CommonModule, FamilyShellComponent],
  template: `
  <family-shell [family]="family" [familyId]="familyId"></family-shell>
  <div class="grid grid-2">
    <div class="card">
      <div class="panel-head"><div><h3>Family tree (relationships)</h3><div class="meta">Members grouped by relationship.</div></div></div>
      <div *ngFor="let group of groups" style="margin-bottom:14px">
        <div style="font-weight:700;margin-bottom:8px">{{group.name}} <span class="meta">({{group.items.length}})</span></div>
        <div class="stack" style="gap:8px">
          <div *ngFor="let m of group.items" class="list-item">
            <div class="row" style="gap:10px">
              <div class="post-avatar" style="width:36px;height:36px;border-radius:999px;overflow:hidden">
                <img *ngIf="m.user?.profile?.avatarUrl" [src]="m.user?.profile?.avatarUrl" style="width:100%;height:100%;object-fit:cover;display:block">
                <span *ngIf="!m.user?.profile?.avatarUrl">{{(m.user?.profile?.displayName||m.user?.email||'M').slice(0,1)}}</span>
              </div>
              <div><div style="font-weight:600">{{m.user?.profile?.displayName || m.user?.email}}</div><div class="meta">{{m.relationship || 'Relationship not set'}} · <span [style.color]="m.isOnline ? '#16A34A' : '#94A3B8'">{{m.isOnline ? 'Online' : 'Offline'}}</span></div></div>
            </div>
            <span class="badge" [class.green]="m.status==='active'" [class.amber]="m.status!=='active'">{{m.status}}</span>
          </div>
        </div>
      </div>
      <div *ngIf="!groups.length" class="empty">No members yet.</div>
    </div>
    <div class="card">
      <div class="panel-head"><div><h3>On this day</h3><div class="meta">Memories and posts from this date in past years.</div></div></div>
      <div *ngIf="onThisDay?.memories?.length || onThisDay?.posts?.length; else noneDay">
        <div *ngFor="let m of (onThisDay?.memories||[])" class="list-item"><div><div style="font-weight:600">📖 {{m.title}}</div><div class="meta">{{m.memoryDate || m.createdAt | date:'mediumDate'}}</div></div></div>
        <div *ngFor="let p of (onThisDay?.posts||[])" class="list-item"><div><div style="font-weight:600">📝 {{p.body | slice:0:80}}</div><div class="meta">{{p.createdAt | date:'mediumDate'}} · {{p.author?.user?.profile?.displayName || 'Member'}}</div></div></div>
      </div>
      <ng-template #noneDay><div class="empty">No memories or posts on this day yet.</div></ng-template>
    </div>
  </div>`
})
export class FamilyTreePage implements OnInit {
  familyId=''; family:any; members:any[]=[]; groups:any[]=[]; onThisDay:any=null;
  constructor(private route: ActivatedRoute, private api: ApiService) {}
  ngOnInit(){ this.familyId = this.route.snapshot.paramMap.get('familyId') || ''; this.load(); }
  load(){
    this.api.get(`/api/v1/families/${this.familyId}`).subscribe(r=>this.family=r);
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/members`).subscribe(r=>{ this.members=r as any[]; this.build(); });
    this.api.get(`/api/v1/families/${this.familyId}/on-this-day`).subscribe({ next:r=>this.onThisDay=r, error:()=>{} });
  }
  build(){
    const map = new Map<string, any[]>();
    for(const m of this.members){ const k = (m.relationship || 'Unspecified').trim() || 'Unspecified'; if(!map.has(k)) map.set(k, []); map.get(k)!.push(m); }
    this.groups = Array.from(map.entries()).map(([name,items])=>({name,items})).sort((a,b)=>a.name.localeCompare(b.name));
  }
}
