/**
 * FamilyHub - apps/web/src/app/features/memories/memories.page.ts
 * Purpose: memories list/create + "On this day" highlights.
 */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common'; import { FormsModule } from '@angular/forms'; import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service'; import { FamilyShellComponent } from '../families/family-shell.component';
import { UiService } from '../../core/ui.service';
import { DateInputComponent } from '../../shared/calendar/date-input.component';
import { DateTextComponent } from '../../shared/calendar/date-text.component';
@Component({ standalone:true, imports:[CommonModule,FormsModule,FamilyShellComponent,DateInputComponent,DateTextComponent], template:`
<family-shell [family]="family" [familyId]="familyId"></family-shell>
<div class="grid grid-2">
  <div class="card"><div class="panel-head"><div><h3>Add memory</h3><div class="meta">Save a family story or milestone.</div></div></div>
    <div class="stack"><input class="input" [(ngModel)]="title" placeholder="Title"><app-date-input [value]="memoryDate" (valueChange)="memoryDate = $any($event)"></app-date-input><textarea class="input" rows="3" [(ngModel)]="description" placeholder="What happened?"></textarea>
    <div><label class="btn btn-secondary" style="margin:0;cursor:pointer;display:inline-flex;align-items:center;gap:8px">Photo/Video<input type="file" accept="image/*,video/*" multiple (change)="onFiles($event)" style="display:none"></label>
      <div class="meta" style="margin-top:8px" *ngIf="selectedFiles.length">{{selectedFiles.length}} file(s) selected</div>
      <div *ngIf="previews.length" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
        <div *ngFor="let p of previews; let i=index" style="position:relative">
          <img *ngIf="p.type==='image'" [src]="p.url" style="width:84px;height:84px;object-fit:cover;border-radius:10px;border:1px solid #D9E6F7">
          <video *ngIf="p.type==='video'" [src]="p.url" style="width:120px;height:84px;object-fit:cover;border-radius:10px;border:1px solid #D9E6F7;background:#000"></video>
          <button type="button" class="btn btn-secondary" (click)="removeFile(i)" style="position:absolute;top:-8px;right:-8px;padding:2px 7px;line-height:1;border-radius:999px">×</button>
        </div>
      </div>
    </div>
    <button class="btn btn-primary" (click)="create()" [disabled]="saving">{{saving ? 'Saving...' : 'Save memory'}}</button></div></div>
  <div class="card"><div class="panel-head"><div><h3>On this day</h3><div class="meta">From this date in past years.</div></div></div>
    <div *ngIf="onThisDay?.memories?.length || onThisDay?.posts?.length; else noneDay" class="stack">
      <div *ngFor="let m of (onThisDay?.memories||[])" class="list-item"><div><div style="font-weight:700">?? {{m.title}}</div><div class="meta"><app-date-text [value]="m.memoryDate || m.createdAt"></app-date-text></div></div></div>
      <div *ngFor="let p of (onThisDay?.posts||[])" class="list-item"><div><div style="font-weight:700">?? {{(p.body||'') | slice:0:90}}</div><div class="meta"><app-date-text [value]="p.createdAt"></app-date-text></div></div></div>
    </div>
    <ng-template #noneDay><div class="empty">No "on this day" memories yet.</div></ng-template>
  </div>
</div>
<div class="card" style="margin-top:20px"><div class="panel-head"><div><h3>Family memories</h3><div class="meta">All saved memories.</div></div><span class="pill">{{memories.length}}</span></div>
  <div class="stack"><div *ngFor="let m of memories" class="list-item" style="align-items:flex-start"><div style="flex:1"><strong>{{m.title}}</strong><div class="meta">{{m.memoryDate | date:'longDate'}} � {{m.category}}</div><p style="margin:8px 0 0 0;color:#475569">{{m.description}}</p>
    <div *ngIf="m.media?.length" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
      <ng-container *ngFor="let mm of m.media">
        <img *ngIf="(mm.media?.mimeType||'').startsWith('image/')" [src]="mediaUrl(mm.media)" style="width:120px;height:90px;object-fit:cover;border-radius:10px;border:1px solid #D9E6F7">
        <video *ngIf="(mm.media?.mimeType||'').startsWith('video/')" [src]="mediaUrl(mm.media)" controls preload="metadata" style="width:180px;height:110px;border-radius:10px;border:1px solid #D9E6F7;background:#000"></video>
      </ng-container>
    </div>
  </div></div>
  <div *ngIf="!memories.length" class="empty">No memories yet.</div></div></div>`})
export class MemoriesPage implements OnInit { familyId=''; family:any; memories:any[]=[]; onThisDay:any=null; title=''; description=''; memoryDate=''; selectedFiles:File[]=[]; previews:{url:string;type:'image'|'video'}[]=[]; saving=false;
  constructor(private route:ActivatedRoute, private api:ApiService, private ui:UiService){}
  ngOnInit(){this.familyId=this.route.snapshot.paramMap.get('familyId')||''; this.load();}
  load(){this.api.get(`/api/v1/families/${this.familyId}`).subscribe(r=>this.family=r); this.api.get<any[]>(`/api/v1/families/${this.familyId}/memories`).subscribe(r=>this.memories=r as any[]); this.api.get(`/api/v1/families/${this.familyId}/on-this-day`).subscribe({next:r=>this.onThisDay=r,error:()=>{}}); }
  mediaUrl(m:any){ if(!m) return ''; const u=m.downloadUrl||m.url; if(u) return u; const key=(m.storageKey||'').replace(/^\/+/, ''); return key ? `/uploads/${key}` : ''; }
  onFiles(ev: Event){ const input=ev.target as HTMLInputElement; const files=Array.from(input.files||[]); for(const f of files){ this.selectedFiles.push(f); const r=new FileReader(); r.onload=()=>this.previews.push({url:String(r.result||''), type: (f.type||'').startsWith('video/') ? 'video':'image'}); r.readAsDataURL(f); } input.value=''; }
  removeFile(i:number){ this.selectedFiles.splice(i,1); this.previews.splice(i,1); }
  async create(){
    if(!this.title.trim()) { this.ui.warn('Title required','Enter a memory title.'); return; }
    this.saving=true;
    try {
      const mediaIds:string[] = [];
      for(const file of this.selectedFiles){
        const dataBase64 = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result||'')); r.onerror = () => reject(r.error); r.readAsDataURL(file); });
        const media:any = await this.api.post(`/api/v1/families/${this.familyId}/media/upload`, { originalName: file.name, mimeType: file.type || 'application/octet-stream', dataBase64 }).toPromise();
        if(media?.id) mediaIds.push(media.id);
      }
      this.api.post(`/api/v1/families/${this.familyId}/memories`,{title:this.title,description:this.description,memoryDate:this.memoryDate||undefined,mediaIds}).subscribe({next:()=>{this.title='';this.description='';this.memoryDate='';this.selectedFiles=[];this.previews=[];this.saving=false;this.ui.success('Memory saved'); this.load();}, error:(e:any)=>{this.saving=false; this.ui.error('Could not save memory', e?.error?.message||'Try again.');}});
    } catch(e:any){ this.saving=false; this.ui.error('Upload failed', e?.error?.message || 'Could not upload media.'); }
  }
}
