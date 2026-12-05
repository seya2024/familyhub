import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { FamilyShellComponent } from '../families/family-shell.component';
import { UiService } from '../../core/ui.service';
import { DateTimeTextComponent } from '../../shared/calendar/date-time-text.component';
import { io, Socket } from 'socket.io-client';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, FamilyShellComponent, DateTimeTextComponent],
  template: `
<family-shell [family]="family" [familyId]="familyId"></family-shell>
<div class="grid grid-2" style="align-items:start">
  <div class="card" style="min-height:520px">
    <div class="panel-head">
      <div>
        <h3 style="margin:0 0 4px">Chats</h3>
        <div class="meta">Private and group conversations for this family space.</div>
      </div>
      <button class="btn btn-primary" (click)="showNew=true">+ New chat</button>
    </div>

    <div *ngIf="showNew" class="card" style="margin:0 0 12px;background:#F8FAFC;box-shadow:none">
      <div style="font-weight:700;margin-bottom:8px">Start a conversation</div>
      <div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap">
        <button class="btn" [class.btn-primary]="mode==='direct'" [class.btn-secondary]="mode!=='direct'" (click)="mode='direct'">Private chat</button>
        <button class="btn" [class.btn-primary]="mode==='group'" [class.btn-secondary]="mode!=='group'" (click)="mode='group'">Group chat</button>
      </div>
      <div *ngIf="mode==='group'" style="margin-bottom:10px">
        <label class="label">Group name</label>
        <input class="input" [(ngModel)]="groupTitle" placeholder="e.g. Siblings, Parents, Event planning">
      </div>
      <label class="label">{{mode==='direct' ? 'Select a member' : 'Select members'}}</label>
      <div style="max-height:180px;overflow:auto;display:grid;gap:6px;margin-bottom:10px">
        <label *ngFor="let m of members" class="list-item" style="cursor:pointer;padding:10px 12px">
          <div style="display:flex;align-items:center;gap:10px">
            <input [type]="mode==='direct' ? 'radio' : 'checkbox'" [name]="'pick-'+mode" [checked]="isPicked(m.id)" (change)="togglePick(m.id)">
            <div class="avatar" style="width:32px;height:32px;font-size:12px">{{initials(m)}}</div>
            <div>
              <div style="font-weight:600;font-size:14px">{{nameOf(m)}}</div>
              <div class="meta" style="font-size:12px">{{m.role || 'member'}}</div>
            </div>
          </div>
        </label>
        <div *ngIf="!members.length" class="meta">No other members found.</div>
      </div>
      <div class="row" style="gap:8px;justify-content:flex-end">
        <button class="btn btn-secondary" (click)="cancelNew()">Cancel</button>
        <button class="btn btn-primary" (click)="createChat()" [disabled]="creating">{{creating ? 'Creating...' : (mode==='direct' ? 'Start private chat' : 'Create group')}}</button>
      </div>
    </div>

    <div class="stack">
      <div *ngFor="let c of conversations" class="list-item" style="cursor:pointer;align-items:flex-start" [style.borderColor]="selectedId===c.id ? '#93C5FD' : ''" [style.background]="selectedId===c.id ? '#F8FBFF' : '#fff'" (click)="open(c.id)">
        <div style="display:flex;gap:12px;align-items:flex-start;flex:1">
          <div class="avatar" style="width:40px;height:40px;font-size:13px;background:linear-gradient(135deg,#1D4ED8,#7C3AED);color:#fff">{{chatIcon(c)}}</div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
              <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{chatTitle(c)}}</div>
              <span class="pill" style="font-size:11px">{{c.type==='family_group' ? 'Group' : 'Private'}}</span>
            </div>
            <div class="meta" style="margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{c.messages?.[0]?.body || 'No messages yet'}}</div>
          </div>
        </div>
      </div>
      <div *ngIf="!conversations.length" class="empty">No conversations yet. Start a private or group chat.</div>
    </div>
  </div>

  <div class="card" style="min-height:520px;display:flex;flex-direction:column">
    <ng-container *ngIf="selectedConversation; else noChat">
      <div class="panel-head" style="margin-bottom:12px">
        <div style="display:flex;gap:12px;align-items:center">
          <div class="avatar" style="width:42px;height:42px;background:linear-gradient(135deg,#1D4ED8,#7C3AED);color:#fff">{{chatIcon(selectedConversation)}}</div>
          <div>
            <h3 style="margin:0 0 4px">{{chatTitle(selectedConversation)}}</h3>
            <div class="meta">{{selectedConversation.type==='family_group' ? 'Group chat' : 'Private chat'}} · {{memberCount(selectedConversation)}} participant(s)</div>
          </div>
        </div>
        <span class="pill">{{loadingMessages ? 'Refreshing...' : 'Live updates'}}</span>
      </div>

      <div style="flex:1;min-height:320px;max-height:420px;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:6px 2px" id="chatScroll">
        <div *ngFor="let m of messages" style="display:flex" [style.justifyContent]="isMine(m) ? 'flex-end' : 'flex-start'">
          <div [style.maxWidth]="'78%'" [style.background]="isMine(m) ? 'linear-gradient(135deg,#2563EB,#1D4ED8)' : '#F8FAFC'" [style.color]="isMine(m) ? '#fff' : '#0f172a'" [style.border]="isMine(m) ? 'none' : '1px solid #E2E8F0'" style="padding:10px 12px;border-radius:16px;box-shadow:0 4px 12px rgba(15,23,42,.04)">
            <div style="font-size:11px;font-weight:700;margin-bottom:4px" [style.color]="isMine(m) ? 'rgba(255,255,255,.85)' : '#64748B'">{{m.sender?.user?.profile?.displayName || 'Member'}}<span *ngIf="isMine(m)"> (You)</span></div>
            <div style="white-space:pre-wrap;word-break:break-word;line-height:1.5">{{m.body}}</div>
            <div style="font-size:11px;margin-top:6px;text-align:right" [style.color]="isMine(m) ? 'rgba(255,255,255,.75)' : '#94A3B8'"><app-date-time-text [value]="m.createdAt"></app-date-time-text></div>
          </div>
        </div>
        <div *ngIf="!messages.length" class="empty" style="margin:auto">No messages yet. Say hello to start the conversation.</div>
        <div *ngIf="typingUser" class="meta" style="padding:4px 8px;font-style:italic">{{typingUser}} is typing...</div>
      </div>

      <div style="margin-top:12px;position:relative">
        <div *ngIf="showEmoji" class="card" style="position:absolute;bottom:58px;left:0;z-index:20;padding:8px;margin:0;max-width:320px;max-height:220px;overflow:auto;box-shadow:0 10px 24px rgba(0,0,0,.12)">
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            <button type="button" *ngFor="let e of emojis" (click)="addEmoji(e)" style="border:1px solid #e5e7eb;background:#fff;border-radius:8px;padding:6px 8px;cursor:pointer;font-size:18px;line-height:1">{{e}}</button>
          </div>
        </div>
        <div style="display:flex;gap:10px;align-items:flex-end">
          <button type="button" class="btn btn-secondary" (click)="showEmoji=!showEmoji" style="padding:10px 12px;font-size:18px">😊</button>
          <label class="btn btn-secondary" style="padding:10px 12px;font-size:18px;cursor:pointer;margin:0">📷<input type="file" accept="image/*" (change)="sendPhoto($event)" style="display:none"></label>
          <textarea class="input" [(ngModel)]="draft" (keydown)="onEnter($event)" (input)="onDraftChange()" placeholder="Write a message..." rows="2" style="flex:1;resize:vertical;min-height:46px"></textarea>
          <button class="btn btn-primary" (click)="send()" [disabled]="sending || !draft.trim()">{{sending ? 'Sending...' : 'Send'}}</button>
        </div>
      </div>
    </ng-container>
    <ng-template #noChat>
      <div class="empty" style="margin:auto;max-width:360px">
        <div style="font-size:34px;margin-bottom:10px">💬</div>
        <div style="font-weight:700;color:#0f172a;margin-bottom:6px">Select a conversation</div>
        <div class="meta">Choose a private or group chat, or create a new one to start messaging.</div>
      </div>
    </ng-template>
  </div>
</div>
`
})
export class MessagingPage implements OnInit, OnDestroy {
  familyId = '';
  family: any;
  me: any;
  members: any[] = [];
  conversations: any[] = [];
  messages: any[] = [];
  selectedId = '';
  draft = '';
  sending = false;
  showEmoji = false;
  showGroupInfo = false;
  typingUser = '';
  private socket?: Socket;
  private typingTimer: any;
  emojis = ['😀','😁','😂','🤣','😊','😍','😘','😎','🤔','🙏','👍','👎','👏','🔥','🎉','❤️','💙','✅','❌','😢','😡','🙌','🤝','💐','🌹','☕','🍰','🏠','📷','💬'];
  loadingMessages = false;
  poll: any;

  showNew = false;
  mode: 'direct' | 'group' = 'direct';
  groupTitle = '';
  picked = new Set<string>();
  creating = false;

  constructor(private route: ActivatedRoute, private api: ApiService, private ui: UiService) {}

  ngOnInit() {
    this.connectSocket();
    this.familyId = this.route.snapshot.paramMap.get('familyId') || '';
    this.api.get<any>('/api/v1/users/me').subscribe({ next: r => { this.me = r; this.loadMembers(); }, error: () => this.loadMembers() });
    this.load();
    this.poll = setInterval(() => { if (this.selectedId) this.refreshMessages(true); this.refreshConversations(); }, 5000);
  }
  ngOnDestroy() {
    try { this.socket?.disconnect(); } catch {} if (this.poll) clearInterval(this.poll); }

  get selectedConversation() { return this.conversations.find(c => c.id === this.selectedId) || null; }

  load() {
    this.api.get(`/api/v1/families/${this.familyId}`).subscribe({ next: r => this.family = r, error: () => {} });
    this.refreshConversations();
  }
  refreshConversations() {
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/conversations`).subscribe({ next: r => this.conversations = r || [], error: () => {} });
  }
  loadMembers() {
    this.api.get<any[]>(`/api/v1/families/${this.familyId}/members`).subscribe({ next: (r: any[]) => {
      const meId = this.me?.id;
      this.members = (r || []).filter(m => m.status === 'active' && m.userId !== meId);
    }, error: () => this.members = [] });
  }

  open(id: string) { this.selectedId = id; this.typingUser=''; this.refreshMessages(); this.joinConversationRoom(); }
  refreshMessages(silent = false) {
    if (!this.selectedId) return;
    if (!silent) this.loadingMessages = true;
    this.api.get<any[]>(`/api/v1/conversations/${this.selectedId}/messages`).subscribe({
      next: r => { this.messages = r || []; this.loadingMessages = false; },
      error: () => { this.loadingMessages = false; }
    });
  }

  connectSocket() {
    try {
      const token = localStorage.getItem('fh_access_token') || '';
      this.socket = io((location.origin.replace(':4200', ':3000')) + '/realtime', { auth: { token }, transports: ['websocket','polling'] });
      this.socket.on('conversation.typing', (p:any) => {
        if (p?.conversationId !== this.selectedId) return;
        if (p?.userId === this.me?.id) return;
        this.typingUser = p?.typing ? (p?.displayName || 'Someone') : '';
        if (this.typingTimer) clearTimeout(this.typingTimer);
        if (p?.typing) this.typingTimer = setTimeout(()=> this.typingUser='', 2500);
      });
    } catch {}
  }
  joinConversationRoom() {
    try { if (this.selectedId) this.socket?.emit('conversation.join', { conversationId: this.selectedId }); } catch {}
  }
  onDraftChange() {
    try { if (this.selectedId) this.socket?.emit('conversation.typing', { conversationId: this.selectedId, typing: !!this.draft?.trim(), displayName: this.me?.profile?.displayName || this.me?.email || 'Someone' }); } catch {}
  }
  addEmoji(e:string){ this.draft = (this.draft || '') + e; this.onDraftChange(); }
  async sendPhoto(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.selectedId) return;
    if (!file.type.startsWith('image/')) { this.ui.error('Invalid file', 'Please select an image.'); return; }
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.onerror = () => reject(new Error('read failed'));
        r.readAsDataURL(file);
      });
      const asset: any = await this.api.post(`/api/v1/families/${this.familyId}/media/upload`, { originalName: file.name, mimeType: file.type, dataBase64 }).toPromise();
      await this.api.post(`/api/v1/conversations/${this.selectedId}/messages`, { body: this.draft || '', mediaAssetId: asset?.id }).toPromise();
      this.draft = '';
      this.showEmoji = false;
      this.refreshMessages();
      this.refreshConversations();
    } catch (e:any) {
      this.ui.error('Could not send photo', e?.error?.message || 'Please try again.');
    }
  }
  mediaUrl(m:any){ if(!m) return ''; const u=m.downloadUrl||m.url; if(u) return u; const key=String(m.storageKey||'').replace(/^\/+/, ''); if(!key) return ''; return key.startsWith('http') ? key : ('/uploads/' + key); }
  onEnter(ev: KeyboardEvent) {
    if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); this.send(); }
  }
  send() {
    try { if (this.selectedId) this.socket?.emit('conversation.typing', { conversationId: this.selectedId, typing: false, displayName: this.me?.profile?.displayName || this.me?.email || 'Someone' }); } catch {}
    const body = (this.draft || '').trim();
    if (!body || !this.selectedId || this.sending) return;
    this.sending = true;
    this.api.post(`/api/v1/conversations/${this.selectedId}/messages`, { body }).subscribe({
      next: () => { this.draft = ''; this.sending = false; this.refreshMessages(true); this.refreshConversations(); },
      error: (e: any) => { this.sending = false; this.ui.error('Message failed', e?.error?.message || 'Could not send message.'); }
    });
  }

  nameOf(m: any) { return m?.user?.profile?.displayName || m?.user?.email || 'Member'; }
  initials(m: any) { const n = this.nameOf(m).trim(); return n.split(/\s+/).slice(0,2).map((p:string)=>p[0]).join('').toUpperCase() || 'M'; }
  isPicked(id: string) { return this.picked.has(id); }
  togglePick(id: string) {
    if (this.mode === 'direct') { this.picked.clear(); this.picked.add(id); return; }
    if (this.picked.has(id)) this.picked.delete(id); else this.picked.add(id);
  }
  cancelNew() { this.showNew = false; this.mode = 'direct'; this.groupTitle = ''; this.picked.clear(); }

  createChat() {
    const ids = Array.from(this.picked);
    if (!ids.length) { this.ui.warn('Select a member', this.mode === 'direct' ? 'Choose someone to start a private chat.' : 'Choose at least one member for the group.'); return; }
    if (this.mode === 'direct' && ids.length !== 1) { this.ui.warn('Select one member', 'Private chat is between you and one member.'); return; }
    if (this.mode === 'group' && !this.groupTitle.trim()) { this.ui.warn('Group name required', 'Please enter a group name.'); return; }

    if (this.mode === 'direct') {
      const existing = this.conversations.find(c => c.type !== 'family_group' && (c.members || []).length === 2 && (c.members || []).some((x: any) => x.membershipId === ids[0]));
      if (existing) { this.open(existing.id); this.cancelNew(); return; }
    }

    this.creating = true;
    const payload: any = { memberIds: ids, type: this.mode === 'group' ? 'family_group' : 'direct', title: this.mode === 'group' ? this.groupTitle.trim() : undefined };
    this.api.post<any>(`/api/v1/families/${this.familyId}/conversations`, payload).subscribe({
      next: (c: any) => {
        this.creating = false;
        this.cancelNew();
        this.refreshConversations();
        setTimeout(() => { if (c?.id) this.open(c.id); this.refreshConversations(); }, 300);
        this.ui.success(this.mode === 'group' ? 'Group chat created' : 'Private chat ready');
      },
      error: (e: any) => { this.creating = false; this.ui.error('Could not create chat', e?.error?.message || 'Please try again.'); }
    });
  }

  chatTitle(c: any) {
    if (c?.title) return c.title;
    const others = (c?.members || []).filter((m: any) => m?.member?.userId !== this.me?.id);
    if (c?.type === 'family_group') return 'Family group';
    if (others.length === 1) return others[0]?.member?.user?.profile?.displayName || 'Private chat';
    if (others.length > 1) return others.map((m: any) => m?.member?.user?.profile?.displayName || 'Member').slice(0, 2).join(', ');
    return c?.type === 'family_group' ? 'Group chat' : 'Private chat';
  }
  chatIcon(c: any) {
    if (c?.type === 'family_group') return '👥';
    const t = this.chatTitle(c); return (t || 'P').split(/\s+/).slice(0,2).map((p:string)=>p[0]).join('').toUpperCase();
  }
  memberCount(c: any) { return (c?.members || []).length || 0; }
  isMine(m: any) { const senderUserId = m?.sender?.userId || m?.sender?.user?.id; return !!this.me?.id && senderUserId === this.me.id; }
}
