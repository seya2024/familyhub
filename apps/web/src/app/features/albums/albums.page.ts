import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { FamilyShellComponent } from '../families/family-shell.component';
import { UiService } from '../../core/ui.service';

/** Family albums page: create albums, view album media, upload/add media. */
@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, FamilyShellComponent],
  template: `
  <family-shell [family]="family" [familyId]="familyId"></family-shell>
  <div class="grid grid-2">
    <div class="card">
      <div class="panel-head"><div><h3>📷 Create album</h3><div class="meta">Organize family photos and memories into albums.</div></div></div>
      <div class="stack">
        <div class="field"><label class="label">Album title</label><input class="input" [(ngModel)]="title" placeholder="e.g. Summer 2026"></div>
        <div class="field"><label class="label">Description</label><textarea class="input" rows="3" [(ngModel)]="description" placeholder="What is this album about?"></textarea></div>
        <button class="btn btn-primary" (click)="create()">➕ Create album</button>
      </div>
      <div style="height:1px;background:var(--border);margin:20px 0"></div>
      <div class="panel-head"><div><h3>🖼️ Albums</h3><div class="meta">Select an album to view and add media.</div></div><span class="pill">{{albums.length}}</span></div>
      <div class="list">
        <div *ngFor="let a of albums" class="list-item" style="cursor:pointer" (click)="open(a.id)">
          <div>
            <div style="font-weight:700">{{a.title}}</div>
            <div class="meta">{{a.description || 'No description'}} · {{a.media?.length || 0}} items</div>
          </div>
          <button class="btn btn-secondary" style="padding:8px 12px" (click)="open(a.id); $event.stopPropagation()">Open</button>
        </div>
        <div *ngIf="!albums.length" class="empty">No albums yet.</div>
      </div>
    </div>

    <div class="card">
      <div class="panel-head"><div><h3>📁 {{selected?.title || 'Album details'}}</h3><div class="meta">{{selected?.description || 'Open an album to manage its media.'}}</div></div><span class="pill" *ngIf="selected">{{selected?.media?.length || 0}} items</span></div>
      <div *ngIf="!selected" class="empty">Select an album from the list to view details.</div>
      <div *ngIf="selected" class="stack">
        <div class="card" style="padding:16px;box-shadow:none;background:#F8FAFF">
          <div style="font-weight:700;margin-bottom:10px">Add photo/file</div>
          <div class="stack" style="gap:10px">
            <input class="input" type="file" (change)="onFile($event)">
            <div class="row">
              <button class="btn btn-primary" (click)="uploadAndAdd()" [disabled]="uploading">{{uploading ? '⏳ Uploading...' : '⬆️ Upload & add to album'}}</button>
              <button class="btn btn-secondary" (click)="loadFamilyMedia()">↻ Load family media</button>
            </div>
            <div class="meta">Uploads media to the family space, then attaches it to this album.</div>
          </div>
        </div>

        <div *ngIf="familyMedia.length">
          <div style="font-weight:700;margin-bottom:10px">Family media library</div>
          <div class="list">
            <div class="list-item" *ngFor="let m of familyMedia">
              <div><div style="font-weight:600">{{m.originalName || m.objectKey}}</div><div class="meta">{{m.mimeType}} · {{m.status}}</div></div>
              <button class="btn btn-secondary" style="padding:8px 12px" (click)="addExisting(m.id)">➕ Add</button>
            </div>
          </div>
        </div>

        <div>
          <div style="font-weight:700;margin-bottom:10px">Media in this album</div>
          <div *ngIf="!(selected?.media?.length)" class="empty">No media in this album yet.</div>
          <div class="grid grid-2" style="gap:12px">
            <div class="card" *ngFor="let item of (selected?.media || [])" style="padding:12px;box-shadow:none">
              <div style="height:120px;border-radius:12px;background:#EEF4FF;display:grid;place-items:center;color:#5B7AA6;font-weight:700;margin-bottom:10px;overflow:hidden">
                <img *ngIf="(item.media?.mimeType||'').startsWith('image/')" [src]="mediaUrl(item.media)" [alt]="item.media?.originalName || 'media'" style="width:100%;height:100%;object-fit:cover;cursor:zoom-in" (click)="openPreview(mediaUrl(item.media), item.media?.originalName)">
                <span *ngIf="!(item.media?.mimeType||'').startsWith('image/')">📎 {{item.media?.mimeType || 'file'}}</span>
              </div>
              <div style="font-weight:600;font-size:13px">{{item.media?.originalName || 'Media item'}}</div>
              <div class="meta">{{item.media?.mimeType}}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`
})
export class AlbumsPage implements OnInit {
  familyId = ''; family: any; albums: any[] = []; selected: any = null;
  title = ''; description = ''; file: File | null = null; uploading = false; familyMedia: any[] = [];
  imageFit: Record<string,'contain'|'cover'> = {}; previewImage: string | null = null; previewTitle = '';

  constructor(private route: ActivatedRoute, private api: ApiService, private ui: UiService) {}
  ngOnInit() { this.familyId = this.route.snapshot.paramMap.get('familyId') || ''; this.load(); }
  load() {
    this.api.get(`/api/v1/families/${this.familyId}`).subscribe((r) => (this.family = r));
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/albums`).subscribe((r) => (this.albums = r as any[]));
  }
  open(albumId: string) { this.api.get(`/api/v1/albums/${albumId}`).subscribe({ next: (r) => (this.selected = r), error: (e) => this.ui.error('Failed to open album', e?.error?.message || '') }); }
  create() {
    if (!this.title.trim()) { this.ui.warn('Validation', 'Album title is required.'); return; }
    this.api.post(`/api/v1/families/${this.familyId}/albums`, { title: this.title, description: this.description }).subscribe({
      next: () => { this.ui.success('Album created'); this.title = ''; this.description = ''; this.load(); },
      error: (e) => this.ui.error('Could not create album', e?.error?.message || 'Please try again.')
    });
  }
  onFile(ev: Event) { const input = ev.target as HTMLInputElement; this.file = input.files?.[0] || null; }
  mediaUrl(m:any){ if(!m) return ''; const u=m.downloadUrl||m.url; if(u) return u; const key=(m.storageKey||'').replace(/^\\+/, ''); return key? '/uploads/'+key : ''; }
  toggleFit(id:string){ if(!id) return; this.imageFit[id] = (this.imageFit[id]||'contain')==='contain' ? 'cover':'contain'; }
  openPreview(url:string,title?:string){ this.previewImage=url; this.previewTitle=title||'Photo'; }
  closePreview(){ this.previewImage=null; }
  loadFamilyMedia() { this.api.get<any[]>(`/api/v1/families/${this.familyId}/media`).subscribe({ next: (r) => this.familyMedia = r as any[], error: (e) => this.ui.error('Failed to load media', e?.error?.message || '') }); }
  addExisting(mediaId: string) {
    if (!this.selected) return;
    this.api.post(`/api/v1/albums/${this.selected.id}/media`, { mediaAssetId: mediaId }).subscribe({
      next: () => { this.ui.success('Media added to album'); this.open(this.selected.id); this.load(); },
      error: (e) => this.ui.error('Failed to add media', e?.error?.message || '')
    });
  }
  async uploadAndAdd() {
    if (!this.selected) { this.ui.warn('Select album', 'Open an album first.'); return; }
    if (!this.file) { this.ui.warn('Choose a file', 'Select a photo or file to upload.'); return; }
    this.uploading = true;
    try {
      const dataBase64 = await this.readFile(this.file);
      this.api.post<any>(`/api/v1/families/${this.familyId}/media/upload`, { originalName: this.file.name, mimeType: this.file.type || 'application/octet-stream', dataBase64 }).subscribe({
        next: (media) => {
          this.api.post(`/api/v1/albums/${this.selected.id}/media`, { mediaAssetId: media.id }).subscribe({
            next: () => { this.uploading = false; this.file = null; this.ui.success('Uploaded', 'Photo uploaded and added to album.'); this.open(this.selected.id); this.load(); this.loadFamilyMedia(); },
            error: (e) => { this.uploading = false; this.ui.error('Add failed', e?.error?.message || 'Uploaded but could not add to album.'); }
          });
        },
        error: (e) => { this.uploading = false; this.ui.error('Upload failed', e?.error?.message || 'Could not upload photo.'); }
      });
    } catch { this.uploading = false; this.ui.error('Upload failed', 'Could not read the selected file.'); }
  }

  private readFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(file);
    });
  }
}
