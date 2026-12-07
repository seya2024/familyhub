import { Component, OnInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { FamilyShellComponent } from './family-shell.component';
import { UiService } from '../../core/ui.service';

/** Family feed page: posts, reactions, comments, media, avatars. */
@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, FamilyShellComponent],
  template: `
  <div *ngIf="family">
    <family-shell [family]="family" [familyId]="familyId"></family-shell>
    <div class="grid grid-2">
      <div class="card">
        <div class="panel-head"><div><h3>Share an update</h3><div class="meta">Post an announcement or moment to this family space.</div></div></div>
        <div class="stack">
          <textarea class="input" rows="5" [(ngModel)]="body" placeholder="What's happening in the family? (Ctrl+Enter to publish)" (keydown.control.enter)="publish()"></textarea>
          <div class="row" style="justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap">
            <div class="row" style="gap:8px">
              <button class="btn btn-secondary" type="button" (click)="showComposerEmoji=!showComposerEmoji">😊 Emoji</button>
              <label class="btn btn-secondary" style="margin:0;cursor:pointer">📷 Photo<input type="file" accept="image/*" (change)="onFeedFile($event)" style="display:none"></label>
            </div>
            <button class="btn btn-primary" (click)="publish()" [disabled]="posting || feedUploading">{{posting || feedUploading ? 'Posting...' : 'Publish post'}}</button>
          </div>
          <div *ngIf="showComposerEmoji" class="card" style="padding:12px;box-shadow:none;background:#F8FAFF">
            <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-secondary" style="padding:8px 10px;min-width:40px" *ngFor="let e of emojis" (click)="body = body + e">{{e}}</button></div>
          </div>
          <div *ngIf="feedImagePreview" style="position:relative;border:1px solid var(--border);border-radius:14px;overflow:hidden;background:#F8FAFF">
            <img [src]="feedImagePreview" alt="Selected photo" style="width:100%;max-height:260px;object-fit:contain;display:block;background:#F8FAFC">
            <button class="btn btn-secondary" type="button" (click)="clearFeedFile()" style="position:absolute;top:10px;right:10px;padding:6px 10px">✕ Remove</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="panel-head"><div><h3>Family feed</h3><div class="meta">Recent posts and updates.</div></div><span class="pill">{{posts.length}} posts</span></div>
        <div class="row" style="gap:8px;margin-bottom:12px;flex-wrap:wrap">
          <input class="input" style="flex:1;min-width:180px" [(ngModel)]="searchQuery" placeholder="Search posts, members, memories, events..." (keydown.enter)="runSearch()">
          <button class="btn btn-secondary" (click)="runSearch()" [disabled]="searching">{{searching?'Searching...':'Search'}}</button>
          <button class="btn btn-ghost" *ngIf="searchResults" (click)="clearSearch()">Clear</button>
        </div>
        <div *ngIf="searchResults" class="card" style="padding:12px;margin-bottom:12px;background:#F8FAFF;box-shadow:none">
          <div style="font-weight:700;margin-bottom:8px">Search results</div>
          <div class="meta" *ngIf="!searchResults.posts?.length && !searchResults.members?.length && !searchResults.memories?.length && !searchResults.events?.length">No matches.</div>
          <div *ngIf="searchResults.members?.length"><div class="meta" style="font-weight:700;margin:6px 0">Members</div><div *ngFor="let m of searchResults.members" class="meta">• {{m.user?.profile?.displayName || m.user?.email}} ({{m.relationship||'member'}})</div></div>
          <div *ngIf="searchResults.posts?.length"><div class="meta" style="font-weight:700;margin:6px 0">Posts</div><div *ngFor="let p of searchResults.posts" class="meta">• {{(p.body||'') | slice:0:80}}</div></div>
          <div *ngIf="searchResults.memories?.length"><div class="meta" style="font-weight:700;margin:6px 0">Memories</div><div *ngFor="let m of searchResults.memories" class="meta">• {{m.title}}</div></div>
          <div *ngIf="searchResults.events?.length"><div class="meta" style="font-weight:700;margin:6px 0">Events</div><div *ngFor="let e of searchResults.events" class="meta">• {{e.title}}</div></div>
        </div>
        <div *ngIf="!posts.length" class="empty">No posts yet. Share the first family update.</div>

        <div *ngFor="let p of posts" class="post">
          <div class="post-head">
            <div class="post-author">
              <div class="post-avatar" style="overflow:hidden;width:40px;height:40px;border-radius:999px;flex:0 0 auto">
                <img *ngIf="p.author?.user?.profile?.avatarUrl" [src]="p.author?.user?.profile?.avatarUrl" alt="" style="width:100%;height:100%;object-fit:cover;display:block">
                <span *ngIf="!p.author?.user?.profile?.avatarUrl">{{(p.author?.user?.profile?.displayName||'M').slice(0,1)}}</span>
              </div>
              <div>
                <div style="font-weight:700">{{p.author?.user?.profile?.displayName || 'Family member'}}</div>
                <div class="meta">{{p.createdAt | date:'medium'}} <span *ngIf="p.editedAt">· edited</span></div>
              </div>
            </div>
            <div style="position:relative">
              <button class="btn btn-secondary" style="padding:7px 10px;font-weight:700" (click)="postMenuFor = postMenuFor===p.id ? null : p.id" title="More">⋯</button>
              <div *ngIf="postMenuFor===p.id" class="card" style="position:absolute;right:0;top:42px;z-index:30;min-width:160px;padding:8px;box-shadow:var(--shadow-lg)">
                <button class="btn btn-ghost" style="width:100%;justify-content:flex-start;padding:10px 12px" (click)="startEdit(p); postMenuFor=null">✏️ Edit post</button>
                <button class="btn btn-ghost" style="width:100%;justify-content:flex-start;padding:10px 12px;color:#DC2626" (click)="removePost(p.id); postMenuFor=null">🗑️ Delete post</button>
              </div>
            </div>
          </div>

          <div *ngIf="editingPostId !== p.id" class="post-body">
            {{ expandedPosts[p.id] || (p.body?.length||0) <= 280 ? p.body : (p.body | slice:0:280) + '...' }}
            <button *ngIf="(p.body?.length||0) > 280" class="btn btn-ghost" style="padding:0 4px;color:var(--primary);font-weight:700" (click)="expandedPosts[p.id]=!expandedPosts[p.id]">{{expandedPosts[p.id] ? 'See less' : 'See more'}}</button>
          </div>
          <div *ngIf="editingPostId === p.id" class="stack" style="gap:10px">
            <textarea class="input" rows="4" [(ngModel)]="editPostBody"></textarea>
            <div class="row"><button class="btn btn-primary" style="padding:9px 14px" (click)="savePost(p.id)">Save</button><button class="btn btn-secondary" style="padding:9px 14px" (click)="cancelEdit()">Cancel</button></div>
          </div>

          <div *ngIf="videoEmbed(p.body) as v" style="margin-top:12px;border:1px solid var(--border);border-radius:14px;overflow:hidden;background:#000">
            <iframe *ngIf="!isDirectVideo(v)" [src]="safe(v + '?rel=0')" style="width:100%;aspect-ratio:16/9;border:0;display:block" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
            <video *ngIf="isDirectVideo(v)" [src]="v" controls style="width:100%;max-height:70vh;display:block"></video>
          </div>
          <div *ngIf="p.media?.length" style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
            <ng-container *ngFor="let m of p.media">
              <img *ngIf="(m.media?.mimeType||'').startsWith('image/')" [src]="mediaUrl(m.media)" [alt]="m.media?.originalFilename||'photo'" style="width:100%;height:auto;max-height:70vh;object-fit:contain;display:block;background:#F8FAFC;border-radius:14px;border:1px solid var(--border);cursor:zoom-in" (click)="openPreview(mediaUrl(m.media), m.media?.originalFilename)">
              <video *ngIf="(m.media?.mimeType||'').startsWith('video/')" [src]="mediaUrl(m.media)" controls preload="metadata" style="width:100%;max-height:70vh;display:block;background:#000;border-radius:14px;border:1px solid var(--border)"></video>
            </ng-container>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 2px 0;color:#65676B;font-size:13px">
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <span *ngIf="(p.reactionSummary?.like || 0) > 0">👍 {{p.reactionSummary.like}}</span>
              <span *ngIf="(p.reactionSummary?.love || 0) > 0">❤️ {{p.reactionSummary.love}}</span>
              <span *ngIf="(p.reactionSummary?.care || 0) > 0">🤗 {{p.reactionSummary.care}}</span>
              <span *ngIf="reactionTotal(p) === 0" class="meta">No reactions yet</span>
              <span *ngIf="reactionTotal(p) > 0" class="meta">Total {{reactionTotal(p)}}</span>
            </div>
            <div style="cursor:pointer" (click)="toggleComments(p.id)">{{p._count?.comments || 0}} comments</div>
          </div>
          <div style="margin-top:10px;border-top:1px solid #CED0D4;border-bottom:1px solid #CED0D4;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:4px 0">
            <button class="btn btn-ghost" [style.color]="p.myReaction==='like' ? '#1F6FEB' : '#65676B'" style="width:100%;justify-content:center;padding:10px 6px;border-radius:8px;font-weight:700;font-size:13px" (click)="react(p.id,'like')">👍 Like <span *ngIf="p.reactionSummary?.like">({{p.reactionSummary.like}})</span></button>
            <button class="btn btn-ghost" [style.color]="p.myReaction==='love' ? '#E11D48' : '#65676B'" style="width:100%;justify-content:center;padding:10px 6px;border-radius:8px;font-weight:700;font-size:13px" (click)="react(p.id,'love')">❤️ Love <span *ngIf="p.reactionSummary?.love">({{p.reactionSummary.love}})</span></button>
            <button class="btn btn-ghost" [style.color]="p.myReaction==='care' ? '#D97706' : '#65676B'" style="width:100%;justify-content:center;padding:10px 6px;border-radius:8px;font-weight:700;font-size:13px" (click)="react(p.id,'care')">🤗 Care <span *ngIf="p.reactionSummary?.care">({{p.reactionSummary.care}})</span></button>
            <button class="btn btn-ghost" style="width:100%;justify-content:center;padding:10px 6px;border-radius:8px;font-weight:700;color:#65676B;font-size:13px" (click)="toggleComments(p.id)">💬 Comment</button>
            <button class="btn btn-ghost" style="width:100%;justify-content:center;padding:10px 6px;border-radius:8px;font-weight:700;color:#65676B;font-size:13px" (click)="sharePost(p)">↗ Share</button>
          </div>

          <div *ngIf="openComments[p.id]" style="margin-top:14px;padding:14px;background:#F8FAFC;border:1px solid #EDF1F6;border-radius:14px">
            <div class="stack" style="gap:10px">
              <div *ngFor="let c of (comments[p.id] || [])" style="padding:10px 0;border-bottom:1px solid #EDF1F6">
                <div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px">
                  <div class="row" style="gap:8px;align-items:flex-start;flex:1">
                    <div class="post-avatar" style="width:28px;height:28px;border-radius:999px;overflow:hidden;font-size:11px;flex:0 0 auto">
                      <img *ngIf="c.author?.user?.profile?.avatarUrl" [src]="c.author?.user?.profile?.avatarUrl" alt="" style="width:100%;height:100%;object-fit:cover;display:block">
                      <span *ngIf="!c.author?.user?.profile?.avatarUrl">{{(c.author?.user?.profile?.displayName||'M').slice(0,1)}}</span>
                    </div>
                    <div style="flex:1">
                      <div style="font-weight:600;font-size:13px">{{c.author?.user?.profile?.displayName || 'Member'}} <span class="meta" style="font-weight:400">· {{c.createdAt | date:'short'}} <span *ngIf="c.editedAt">· edited</span></span></div>
                      <div *ngIf="editingCommentId !== c.id" style="margin-top:4px;font-size:13px;color:#475467">{{c.body}}</div>
                      <div *ngIf="editingCommentId === c.id" class="stack" style="margin-top:8px;gap:8px">
                        <input class="input" [(ngModel)]="editCommentBody" (keydown.enter)="saveComment(p.id,c.id)">
                        <div class="row"><button class="btn btn-primary" style="padding:8px 12px" (click)="saveComment(p.id,c.id)">Save</button><button class="btn btn-secondary" style="padding:8px 12px" (click)="cancelEditComment()">Cancel</button></div>
                      </div>
                      <div *ngIf="replyTo[p.id]===c.id" class="row" style="margin-top:8px">
                        <input class="input" [(ngModel)]="replyDraft[c.id]" placeholder="Write a reply... (Enter to send)" style="flex:1" (keydown.enter)="sendReply(p.id,c.id)">
                        <button class="btn btn-primary" style="padding:8px 12px" (click)="sendReply(p.id,c.id)">Reply</button>
                        <button class="btn btn-secondary" style="padding:8px 12px" (click)="replyTo[p.id]=null">✕</button>
                      </div>
                    </div>
                  </div>
                  <div class="row" style="gap:6px;flex:0 0 auto">
                    <button class="btn btn-ghost" style="padding:4px 6px" (click)="likeComment(p.id, c.id)" title="Like comment">👍</button>
                    <button class="btn btn-ghost" style="padding:4px 6px" (click)="replyTo[p.id]=c.id" title="Reply">↩</button>
                    <button class="btn btn-ghost" style="padding:4px 6px" (click)="startEditComment(c)" title="Edit comment">✏️</button>
                    <button class="btn btn-ghost" style="padding:4px 6px;color:#DC2626" (click)="removeComment(p.id,c.id)" title="Delete comment">🗑️</button>
                  </div>
                </div>
              </div>
              <div *ngIf="!(comments[p.id]||[]).length" class="meta">No comments yet. Start the conversation.</div>
              <div class="row">
                <input class="input" [(ngModel)]="commentDraft[p.id]" placeholder="Write a comment... (Enter to send)" style="flex:1" (keydown.enter)="addComment(p.id)">
                <button class="btn btn-secondary" style="padding:10px 12px" (click)="commentDraft[p.id]=(commentDraft[p.id]||'')+'😊'">😊</button>
                <button class="btn btn-primary" style="padding:10px 14px" (click)="addComment(p.id)">Send</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div *ngIf="!family" class="card"><div class="empty">{{loadError || 'Loading family space...'}}</div></div>

  <div *ngIf="previewImage" (click)="closePreview()" style="position:fixed;inset:0;background:rgba(15,23,42,.72);z-index:1200;display:flex;align-items:center;justify-content:center;padding:24px">
    <div (click)="$event.stopPropagation()" style="max-width:min(1100px,96vw);max-height:92vh;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;justify-content:flex-end;align-items:center;gap:12px;color:#fff">
        <button class="btn btn-primary" type="button" style="padding:8px 12px" (click)="closePreview()">Close</button>
      </div>
      <img [src]="previewImage" [alt]="previewTitle" style="width:100%;max-width:96vw;max-height:88vh;object-fit:contain;border-radius:12px;background:#0B1220">
    </div>
  </div>

  <div *ngIf="shareUrl" (click)="closeShare()" style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:1200;display:flex;align-items:center;justify-content:center;padding:20px">
    <div (click)="$event.stopPropagation()" class="card" style="width:min(520px,96vw);padding:20px">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:14px">
        <div style="font-weight:800;font-size:18px">Share</div>
        <button class="btn btn-secondary" (click)="closeShare()">✕</button>
      </div>
      <div class="grid grid-4" style="gap:10px;margin-bottom:16px">
        <button class="btn btn-secondary" style="justify-content:center" (click)="shareTo('whatsapp')">WhatsApp</button>
        <button class="btn btn-secondary" style="justify-content:center" (click)="shareTo('telegram')">Telegram</button>
        <button class="btn btn-secondary" style="justify-content:center" (click)="shareTo('x')">X</button>
        <button class="btn btn-secondary" style="justify-content:center" (click)="shareTo('email')">Email</button>
      </div>
      <div class="card" style="padding:12px;box-shadow:none;background:#F8FAFC;margin-bottom:12px">
        <div class="row" style="gap:12px;align-items:flex-start">
          <img *ngIf="shareImage" [src]="shareImage" alt="thumbnail" style="width:96px;height:72px;object-fit:cover;border-radius:10px;border:1px solid var(--border);background:#fff">
          <div *ngIf="!shareImage" style="width:96px;height:72px;border-radius:10px;border:1px solid var(--border);background:#EEF3FF;display:flex;align-items:center;justify-content:center;color:var(--primary);font-weight:700">FH</div>
          <div style="min-width:0;flex:1">
            <div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{shareTitle || 'Family post'}}</div>
            <div class="meta" style="word-break:break-all;margin-top:4px">{{shareUrl}}</div>
          </div>
        </div>
      </div>
      <div class="field"><label class="label">Link</label>
        <div class="row" style="gap:8px"><input class="input" [value]="shareUrl" readonly style="flex:1"><button class="btn btn-primary" (click)="shareTo('copy')">Copy</button></div>
      </div>
    </div>
  </div>`
})
export class FamilyPage implements OnInit {
  loadError='';
  familyId = ''; family: any; posts: any[] = []; body = ''; posting = false;
  openComments: Record<string, boolean> = {}; comments: Record<string, any[]> = {}; commentDraft: Record<string, string> = {};
  emojis = ['😀','😂','😍','🎉','🙏','👍','❤️','🔥','👏','😢'];
  showComposerEmoji = false; reactionPickerFor: string | null = null;
  postMenuFor: string | null = null;
  searchQuery = ''; searchResults: any = null; searching = false;
  expandedPosts: Record<string, boolean> = {};
  feedFile: File | null = null; feedUploading = false; feedImagePreview: string | null = null;
  previewImage: string | null = null; previewTitle = ''; imageFit: Record<string,'contain'|'cover'> = {};
  shareUrl: string | null = null; shareTitle = ''; shareImage: string | null = null;
  editingPostId: string | null = null; editPostBody = '';
  editingCommentId: string | null = null; editCommentBody = '';
  replyTo: Record<string, string | null> = {}; replyDraft: Record<string, string> = {};

  constructor(private route: ActivatedRoute, private api: ApiService, private ui: UiService, private sanitizer: DomSanitizer) {}
  ngOnInit() { this.familyId = this.route.snapshot.paramMap.get('familyId') || ''; this.load(); }
  load() {
    this.api.get(`/api/v1/families/${this.familyId}`).subscribe((r) => (this.family = r));
    this.api.get<any>(`/api/v1/families/${this.familyId}/feed`).subscribe((r) => (this.posts = r.items || r.data || []));
  }
  onFeedFile(ev: Event) { const input = ev.target as HTMLInputElement; this.feedFile = input.files?.[0] || null; if (this.feedFile) { const r = new FileReader(); r.onload = () => this.feedImagePreview = String(r.result||''); r.readAsDataURL(this.feedFile); } }
  clearFeedFile() { this.feedFile = null; this.feedImagePreview = null; }
  /** Search family content (posts/members/memories/events). */
  runSearch() {
    const q = this.searchQuery.trim();
    if (!q) { this.searchResults = null; return; }
    this.searching = true;
    this.api.get<any>(`/api/v1/families/${this.familyId}/search?q=${encodeURIComponent(q)}`).subscribe({
      next: (r) => { this.searchResults = r; this.searching = false; },
      error: (e: any) => { this.searching = false; this.ui.error('Search failed', e?.error?.message || 'Could not search.'); }
    });
  }
  clearSearch() { this.searchQuery = ''; this.searchResults = null; }
  mediaUrl(m:any){ if(!m) return ''; const u = m.downloadUrl || m.url; if(u) return u; const key = (m.storageKey||'').replace(/^\\+/, ''); return key ? `/uploads/${key}` : ''; }
  safe(url:string): SafeResourceUrl { return this.sanitizer.bypassSecurityTrustResourceUrl(url); }
  videoEmbed(body:string): string | null {
    if(!body) return null;
    const m = body.match(/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if(m?.[1]) return 'https://www.youtube.com/embed/' + m[1];
    const v = body.match(/https?:\/\/\S+\.(mp4|webm|ogg)(\?\S*)?/i);
    if(v?.[0]) return v[0];
    return null;
  }
  isDirectVideo(url:string|null){ return !!url && /\.(mp4|webm|ogg)(\?|$)/i.test(url); }
  toggleFit(id:string){ if(!id) return; this.imageFit[id] = (this.imageFit[id]||'contain') === 'contain' ? 'cover' : 'contain'; }
  openPreview(url:string, title?:string){ this.previewImage = url; this.previewTitle = title || 'Photo'; }
  closePreview(){ this.previewImage = null; }
  async publish() {
    if (!this.body.trim() && !this.feedFile) { this.ui.warn('Validation', 'Write something or choose a photo/video.'); return; }
    this.posting = true;
    let mediaAssetIds: string[] = [];
    try {
      if (this.feedFile) {
        this.feedUploading = true;
        const dataBase64 = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result||'')); r.onerror = () => reject(r.error); r.readAsDataURL(this.feedFile!); });
        const media: any = await this.api.post(`/api/v1/families/${this.familyId}/media/upload`, { originalName: this.feedFile.name, mimeType: this.feedFile.type || 'application/octet-stream', dataBase64 }).toPromise();
        if (media?.id) mediaAssetIds = [media.id];
        this.feedUploading = false;
      }
      const fallback = this.feedFile ? (this.feedFile.type?.startsWith('video/') ? 'Shared a video' : 'Shared a photo') : '';
      this.api.post(`/api/v1/families/${this.familyId}/posts`, { body: this.body || fallback, mediaAssetIds }).subscribe({ next: () => { this.body = ''; this.clearFeedFile(); this.posting = false; this.ui.success('Post published', 'Your update was shared with the family.'); this.load(); }, error: (e) => { this.posting = false; this.ui.error('Could not publish post', e?.error?.message || 'Please try again.'); } });
    } catch (e:any) { this.posting = false; this.feedUploading = false; this.ui.error('Upload failed', e?.error?.message || 'Could not upload photo.'); }
  }
  startEdit(p: any) { this.editingPostId = p.id; this.editPostBody = p.body || ''; }
  cancelEdit() { this.editingPostId = null; this.editPostBody = ''; }
  savePost(postId: string) { const body = this.editPostBody.trim(); if (!body) { this.ui.warn('Validation', 'Post content cannot be empty.'); return; } this.api.patch(`/api/v1/posts/${postId}`, { body }).subscribe({ next: () => { this.cancelEdit(); this.ui.success('Post updated'); this.load(); }, error: (e) => this.ui.error('Update failed', e?.error?.message || 'Unable to update post.') }); }
  async removePost(postId: string) { const ok = await this.ui.confirm('Delete post', 'This post will be removed from the family feed.', 'Delete', 'Cancel', 'danger'); if (!ok) return; this.api.delete(`/api/v1/posts/${postId}`).subscribe({ next: () => { this.ui.success('Post deleted'); this.load(); }, error: (e) => this.ui.error('Delete failed', e?.error?.message || 'Unable to delete post.') }); }
  reactionTotal(p: any) { const s = p?.reactionSummary || {}; return Object.values(s).reduce((a: number, b: any) => a + Number(b || 0), 0); }
  react(postId: string, type: string) { this.api.post(`/api/v1/posts/${postId}/reactions`, { type }).subscribe({ next: () => { this.reactionPickerFor = null; this.ui.success('Reaction saved'); this.load(); }, error: (e) => this.ui.error('Reaction failed', e?.error?.message || 'Unable to react.') }); }
  reactEmoji(postId: string, emoji: string) { this.react(postId, emoji); }
  toggleReactionPicker(postId: string) { this.reactionPickerFor = this.reactionPickerFor === postId ? null : postId; }
  toggleComments(postId: string) { this.openComments[postId] = !this.openComments[postId]; if (this.openComments[postId]) this.loadComments(postId); }
  loadComments(postId: string) { this.api.get<any[]>(`/api/v1/posts/${postId}/comments`).subscribe((r) => (this.comments[postId] = r as any[])); }
  addComment(postId: string) { const body = (this.commentDraft[postId] || '').trim(); if (!body) { this.ui.warn('Comment required', 'Write a comment before sending.'); return; } this.api.post(`/api/v1/posts/${postId}/comments`, { body }).subscribe({ next: () => { this.commentDraft[postId] = ''; this.ui.success('Comment added'); this.loadComments(postId); this.load(); }, error: (e) => this.ui.error('Comment failed', e?.error?.message || 'Unable to add comment.') }); }
  startEditComment(c: any) { this.editingCommentId = c.id; this.editCommentBody = c.body || ''; }
  cancelEditComment() { this.editingCommentId = null; this.editCommentBody = ''; }
  saveComment(postId: string, commentId: string) { const body = this.editCommentBody.trim(); if (!body) return; this.api.patch(`/api/v1/comments/${commentId}`, { body }).subscribe(() => { this.cancelEditComment(); this.loadComments(postId); }); }
  async removeComment(postId: string, commentId: string) { const ok = await this.ui.confirm('Delete comment', 'This comment will be removed.', 'Delete', 'Cancel', 'danger'); if (!ok) return; this.api.delete(`/api/v1/comments/${commentId}`).subscribe({ next: () => { this.ui.success('Comment deleted'); this.loadComments(postId); this.load(); }, error: (e) => this.ui.error('Delete failed', e?.error?.message || 'Unable to delete comment.') }); }
  likeComment(postId: string, commentId: string) { this.api.post(`/api/v1/comments/${commentId}/reactions`, { type: 'like' }).subscribe({ next: () => { this.loadComments(postId); }, error: (e) => this.ui.error('Failed', e?.error?.message || 'Could not like comment.') }); }
  sendReply(postId: string, parentCommentId: string) { const body = (this.replyDraft[parentCommentId]||'').trim(); if(!body){ this.ui.warn('Reply required','Write a reply first.'); return; } this.api.post(`/api/v1/posts/${postId}/comments`, { body, parentCommentId }).subscribe({ next: () => { this.replyDraft[parentCommentId]=''; this.replyTo[postId]=null; this.ui.success('Reply posted'); this.loadComments(postId); this.load(); }, error: (e) => this.ui.error('Reply failed', e?.error?.message || 'Unable to reply.') }); }
  sharePost(p: any) {
    this.shareUrl = window.location.origin + '/families/' + this.familyId;
    this.shareTitle = (p?.body || 'Family post').slice(0, 60);
    const m = (p?.media || []).find((x:any)=> (x?.media?.mimeType||'').startsWith('image/'))?.media;
    this.shareImage = m ? this.mediaUrl(m) : null;
  }
  closeShare(){ this.shareUrl = null; }
  copyShare(){ if(!this.shareUrl) return; navigator.clipboard?.writeText(this.shareUrl).then(()=>{ this.ui.success('Link copied'); }); }
  shareTo(kind:string){
    if(!this.shareUrl) return;
    const u = encodeURIComponent(this.shareUrl); const t = encodeURIComponent(this.shareTitle || 'FamilyHub post');
    const map:any = {
      whatsapp: 'https://wa.me/?text='+t+'%20'+u,
      telegram: 'https://t.me/share/url?url='+u+'&text='+t,
      x: 'https://twitter.com/intent/tweet?url='+u+'&text='+t,
      email: 'mailto:?subject='+t+'&body='+u
    };
    if(kind==='copy'){ this.copyShare(); return; }
    const link = map[kind]; if(link) window.open(link, '_blank');
  }
}
