import { Component, OnInit, HostListener } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { AuthService } from './core/auth.service';
import { ApiService } from './core/api.service';
import { LanguageService } from './core/language.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
  <ng-container *ngIf="isAuthRoute || !isAuthed(); else shell">
    <div style="min-height:100vh;display:flex;flex-direction:column">
      <div style="flex:1"><router-outlet /></div>
      <footer *ngIf="!isAuthRoute" style="padding:12px 16px;text-align:center;color:#64748B;font-size:12px">© {{year}} FamilyHub. {{lang.t('copyright')}}</footer>
    </div>
  </ng-container>

  <ng-template #shell>
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand" style="margin-bottom:18px">
          <div class="brand-mark">FH</div>
          <div><div class="brand-name">FamilyHub</div><div class="brand-sub">{{lang.t('privatePlatform')}}</div></div>
        </div>

        <div class="nav-group">
          <div class="nav-label">{{lang.t('platform')}}</div>
          <a class="nav-link" routerLink="/families" routerLinkActive="active"><span class="nav-icon">⌂</span>{{lang.t('familySpaces')}}</a>
          <a class="nav-link" routerLink="/chat" routerLinkActive="active"><span class="nav-icon">💬</span>Chat</a>
          <a class="nav-link" routerLink="/notifications" routerLinkActive="active"><span class="nav-icon">🔔</span>{{lang.t('notifications')}}</a>
        </div>

        <div class="nav-group">
          <div class="nav-label">Platform Administration</div>
          <a class="nav-link" routerLink="/profile" routerLinkActive="active"><span class="nav-icon">👤</span>{{lang.t('myProfile')}}</a>
          <a class="nav-link" *ngIf="user?.isPlatformAdmin" routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}"><span class="nav-icon">⚙</span>Dashboard</a>
          <a class="nav-link" *ngIf="user?.isPlatformAdmin" routerLink="/admin/users" routerLinkActive="active"><span class="nav-icon">👥</span>User Accounts</a>
          <button class="nav-link" (click)="logout()" style="width:100%;background:none;border:none;cursor:pointer;text-align:left"><span class="nav-icon">↪</span>{{lang.t('signOut')}}</button>
        </div>

        <div style="margin-top:auto;padding-top:24px;border-top:1px solid var(--border)">
          <div class="row" style="gap:10px;align-items:center">
            <div class="avatar" style="overflow:hidden"><img *ngIf="user?.avatarUrl || user?.profile?.avatarUrl" [src]="user?.avatarUrl || user?.profile?.avatarUrl" alt="" style="width:100%;height:100%;object-fit:cover;display:block"><span *ngIf="!(user?.avatarUrl || user?.profile?.avatarUrl)">{{(user?.displayName||user?.profile?.displayName||user?.email||'A').slice(0,1)}}</span></div>
            <div style="min-width:0">
              <div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{user?.displayName || 'Admin'}}</div>
              <div class="meta" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{user?.email}}</div>
            </div>
          </div>
        </div>
      </aside>

      <main class="main">
        <header class="topbar">
          <div style="display:flex;align-items:center;gap:10px;background:#F7F9FC;border:1px solid var(--border);border-radius:12px;padding:0 12px;min-width:280px;max-width:420px;flex:1">
            <span style="font-size:13px;color:#8A94A6">🔎</span>
            <input [placeholder]="lang.t('searchPlaceholder')" [(ngModel)]="q" (keyup.enter)="goSearch()" style="border:none;background:transparent;outline:none;padding:10px 0;width:100%;font-size:13px;color:var(--text)" />
          </div>
          <div class="topbar-right">
            <select class="input" style="width:auto;padding:8px 10px;font-size:12px" [ngModel]="lang.lang()" (ngModelChange)="lang.setLang($event)" title="Language">
              <option value="en">English</option>
              <option value="om">Oromo</option>
              <option value="am">አማርኛ</option>
            </select>
            <a class="bell" routerLink="/chat" title="Chat">💬</a>
            <a class="bell" routerLink="/notifications" [title]="lang.t('notifications')">🔔<span class="bell-dot" *ngIf="unreadCount>0">{{unreadCount}}</span></a>

            <div style="position:relative">
              <button class="row" (click)="profileOpen=!profileOpen" style="gap:8px;background:#fff;border:1px solid var(--border);padding:4px 10px 4px 4px;border-radius:12px;cursor:pointer">
                <div class="avatar" style="overflow:hidden"><img *ngIf="user?.avatarUrl" [src]="user.avatarUrl" alt="" style="width:100%;height:100%;object-fit:cover;display:block"><span *ngIf="!user?.avatarUrl">{{(user?.displayName||user?.email||'A').slice(0,1)}}</span></div>
                <div style="text-align:left;line-height:1.2" class="hide-mobile">
                  <div style="font-size:12px;font-weight:700">{{user?.displayName || 'Admin'}}</div>
                  <div class="meta" style="font-size:10px">{{user?.isPlatformAdmin ? 'Platform admin' : 'Member'}}</div>
                </div>
              </button>
              <div *ngIf="profileOpen" class="profile-menu card" style="position:absolute;right:0;top:48px;z-index:50;padding:12px;min-width:240px">
                <div style="padding:6px 6px 10px;border-bottom:1px solid var(--border);margin-bottom:8px;display:flex;align-items:center;gap:10px">
                  <div class="avatar" style="width:38px;height:38px;overflow:hidden;flex:0 0 38px"><img *ngIf="user?.avatarUrl || user?.profile?.avatarUrl" [src]="user?.avatarUrl || user?.profile?.avatarUrl" alt="" style="width:100%;height:100%;object-fit:cover;display:block"><span *ngIf="!(user?.avatarUrl || user?.profile?.avatarUrl)">{{(user?.displayName||user?.profile?.displayName||user?.email||'A').slice(0,1)}}</span></div>
                  <div style="min-width:0">
                    <div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{user?.displayName || user?.profile?.displayName || 'User'}}</div>
                    <div class="meta" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{user?.email}}</div>
                    <div style="font-size:10px;color:#1F6FEB;font-weight:600;margin-top:2px">{{user?.isPlatformAdmin ? 'Platform admin' : 'Member'}}</div>
                  </div>
                </div>
                <a routerLink="/profile" class="nav-link" (click)="profileOpen=false" style="padding:8px 10px">👤 {{lang.t('myProfile')}}</a>
                <button class="nav-link" (click)="logout()" style="width:100%;background:none;border:none;cursor:pointer;text-align:left;padding:8px 10px">↪ {{lang.t('signOut')}}</button>
              </div>
            </div>
          </div>
        </header>

        <div class="page-container">
          <router-outlet />
          <footer style="padding:18px 4px 4px;text-align:center;color:#64748B;font-size:12px">© {{year}} FamilyHub. {{lang.t('copyright')}}</footer>
        </div>
      </main>
    </div>
  </ng-template>
  `
})
export class AppComponent implements OnInit {
  q = '';
  year = new Date().getFullYear();
  unreadCount = 0;
  profileOpen = false;
  families: any[] = [];
  onlinePeople: { name: string; avatarUrl?: string; familyName: string }[] = [];
  loadingOnline = false;
  private heartbeatTimer: any;

  constructor(public auth: AuthService, private router: Router, private api: ApiService, public lang: LanguageService) {
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe(() => {
      this.profileOpen = false;
      if (this.isAuthed()) this.refreshUnread();
    });
  }

  get user() { return this.auth.user(); }
  isAuthed() { return !!localStorage.getItem('fh_access_token'); }
  get isAuthRoute() { const u = this.router.url; return u === '/login' || u === '/register' || u === '/welcome'; }

  ngOnInit() {
    this.lang.setLang(this.lang.lang());
    if (this.isAuthed()) {
      this.auth.me().subscribe({ next: () => { this.refreshUnread(); this.loadFamilies(); this.startHeartbeat(); }, error: () => {} });
    }
  }

  @HostListener('document:click')
  closeMenus() { /* keep simple; profile menu closes on nav */ }

  goSearch() {
    const q = this.q.trim();
    if (!q) return;
    this.router.navigateByUrl('/families?q=' + encodeURIComponent(q));
  }

  refreshUnread() {
    this.api.get<any>('/api/v1/notifications/unread-count').subscribe({ next: (r) => this.unreadCount = r?.count || 0, error: () => {} });
  }

  loadFamilies() {
    this.api.get<any[]>('/api/v1/families').subscribe({ next: (r) => { this.families = r || []; this.loadOnlinePeople(); }, error: () => this.families = [] });
  }

  loadOnlinePeople() {
    const fams = (this.families || []).slice(0, 5);
    if (!fams.length) { this.onlinePeople = []; return; }
    this.loadingOnline = true;
    let pending = fams.length;
    const acc: any[] = [];
    for (const f of fams) {
      this.api.get<any[]>('/api/v1/families/' + f.id + '/members').subscribe({
        next: (members) => {
          for (const m of (members || [])) {
            if (m.isOnline && m.user?.id !== this.user?.id) acc.push({ name: m.user?.profile?.displayName || m.user?.email || 'Member', avatarUrl: m.user?.profile?.avatarUrl, familyName: f.name || 'Family' });
          }
          pending--; if (pending === 0) { this.onlinePeople = acc.slice(0, 12); this.loadingOnline = false; }
        },
        error: () => { pending--; if (pending === 0) { this.onlinePeople = acc.slice(0, 12); this.loadingOnline = false; } }
      });
    }
  }

  startHeartbeat() {
    const ping = () => this.api.post('/api/v1/users/me/heartbeat', {}).subscribe({ next: () => {}, error: () => {} });
    ping();
    clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(ping, 60000);
  }

  logout() {
    clearInterval(this.heartbeatTimer);
    this.auth.logout();
  }
}
