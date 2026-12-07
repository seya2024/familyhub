import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';

/** Platform administration dashboard page. */
@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="page-header">
    <div>
      <h2>{{lang.t('platformOverview')}}</h2>
      <p>{{lang.t('platformOverviewDesc')}}</p>
    </div>
    <div class="row">
      <span class="badge green"><span class="dot"></span> {{lang.t('systemsOperational')}}</span>
      <button class="btn btn-primary" (click)="load()">{{lang.t('refreshData')}}</button>
    </div>
  </div>

  <div class="error" *ngIf="error" style="margin-bottom:18px">{{error}} - showing platform console layout. Start the backend and sign in as a platform admin to load live data.</div>

  <div class="grid grid-4" style="margin-bottom:22px">
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">{{lang.t('totalUsers')}}</div><div class="kpi-icon" style="background:#EEF4FF;color:#1F6FEB">U</div></div><div class="kpi-value">{{stats.users}}</div><div class="kpi-trend">Platform registered accounts</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">{{lang.t('familySpacesLabel')}}</div><div class="kpi-icon" style="background:#ECFDF8;color:#0FA3A3">F</div></div><div class="kpi-value">{{stats.families}}</div><div class="kpi-trend" style="color:#0F766E">Private communities created</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">{{lang.t('postsShared')}}</div><div class="kpi-icon" style="background:#FFF7ED;color:#D97706">P</div></div><div class="kpi-value">{{stats.posts}}</div><div class="kpi-trend" style="color:#B45309">Family feed activity</div></div>
    <div class="kpi"><div class="row" style="justify-content:space-between"><div class="kpi-label">{{lang.t('mediaAssets')}}</div><div class="kpi-icon" style="background:#F5F3FF;color:#7C3AED">M</div></div><div class="kpi-value">{{stats.media}}</div><div class="kpi-trend" style="color:#6D28D9">Photos, videos & files</div></div>
  </div>

  <div class="dash-3col">
    <!-- LEFT: User segmentation -->
    <div class="card dash-left">
      <div class="panel-head"><div><h3>User segmentation by age</h3><div class="meta">Registered users by group</div></div></div>

      <div class="donut-wrap" *ngIf="ageSegmentation.length">
        <svg viewBox="0 0 120 120" class="donut">
          <circle cx="60" cy="60" r="46" fill="none" stroke="#EDF2F7" stroke-width="16"></circle>
          <circle *ngFor="let s of ageDonut" cx="60" cy="60" r="46" fill="none"
            [attr.stroke]="s.color" stroke-width="16"
            [attr.stroke-dasharray]="s.dash + ' ' + (289 - s.dash)"
            [attr.stroke-dashoffset]="-s.offset"
            transform="rotate(-90 60 60)"></circle>
          <text x="60" y="57" text-anchor="middle" font-size="14" font-weight="800" fill="#183B73">{{totalAge}}</text>
          <text x="60" y="72" text-anchor="middle" font-size="8" fill="#64748B">Users</text>
        </svg>
      </div>

      <div *ngIf="ageSegmentation.length; else noAge" class="age-list">
        <div class="age-row" *ngFor="let a of ageSegmentation; let i=index">
          <div class="age-label"><span class="dot" [style.background]="ageColors[i % ageColors.length]"></span>{{a.label}}</div>
          <div class="age-bar-wrap"><div class="age-bar" [style.width.%]="ageMax ? (a.value / ageMax) * 100 : 0" [style.background]="ageColors[i % ageColors.length]"></div></div>
          <div class="age-val">{{a.value}}</div>
        </div>
      </div>
      <ng-template #noAge><div class="empty">No age data yet.</div></ng-template>
      <div class="meta" style="margin-top:14px">Unknown = users without date of birth.</div>
    </div>

    <!-- MIDDLE: Post engagement graph -->
    <div class="card dash-mid">
      <div class="panel-head">
        <div><h3 style="font-size:16px">Post engagement analytics</h3><div class="meta">Posts, comments, and reactions (last 7 days)</div></div>
        <div class="row" style="gap:10px;flex-wrap:wrap">
          <span class="legend"><span class="dot" style="background:#2F80ED"></span>Posts</span>
          <span class="legend"><span class="dot" style="background:#0FA3A3"></span>Comments</span>
          <span class="legend"><span class="dot" style="background:#F59E0B"></span>Reactions</span>
          <span class="legend"><span class="dot" style="background:#7C3AED"></span>Total trend</span>
        </div>
      </div>

      <div class="eng-svg-wrap" *ngIf="engagement.length">
        <svg viewBox="0 0 700 280" preserveAspectRatio="none" class="eng-svg">
          <!-- grid -->
          <g stroke="#E8EEF6" stroke-width="1">
            <line x1="40" y1="20" x2="680" y2="20"></line>
            <line x1="40" y1="80" x2="680" y2="80"></line>
            <line x1="40" y1="140" x2="680" y2="140"></line>
            <line x1="40" y1="200" x2="680" y2="200"></line>
            <line x1="40" y1="240" x2="680" y2="240"></line>
          </g>
          <!-- y labels -->
          <g fill="#64748B" font-size="10">
            <text x="30" y="24" text-anchor="end">{{engMax}}</text>
            <text x="30" y="84" text-anchor="end">{{Math.round(engMax*0.75)}}</text>
            <text x="30" y="144" text-anchor="end">{{Math.round(engMax*0.5)}}</text>
            <text x="30" y="204" text-anchor="end">{{Math.round(engMax*0.25)}}</text>
            <text x="30" y="244" text-anchor="end">0</text>
          </g>
          <!-- bars -->
          <g *ngFor="let d of engagement; let i=index">
            <rect [attr.x]="barX(i)+8"  [attr.y]="barY(d.posts)"     [attr.width]="18" [attr.height]="barH(d.posts)" rx="4" fill="#2F80ED"></rect>
            <rect [attr.x]="barX(i)+28" [attr.y]="barY(d.comments)"  [attr.width]="18" [attr.height]="barH(d.comments)" rx="4" fill="#0FA3A3"></rect>
            <rect [attr.x]="barX(i)+48" [attr.y]="barY(d.reactions)" [attr.width]="18" [attr.height]="barH(d.reactions)" rx="4" fill="#F59E0B"></rect>
            <text [attr.x]="barX(i)+37" y="268" text-anchor="middle" font-size="11" fill="#475569" font-weight="600">{{d.label}}</text>
          </g>
          <!-- total trend line -->
          <polyline [attr.points]="trendPoints()" fill="none" stroke="#7C3AED" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></polyline>
          <g *ngFor="let d of engagement; let i=index">
            <circle [attr.cx]="barX(i)+37" [attr.cy]="trendY(d)" r="4" fill="#7C3AED"></circle>
          </g>
        </svg>
      </div>

      <div class="grid grid-3" style="margin-top:18px">
        <div style="padding:14px;background:#F8FAFF;border-radius:14px"><div class="meta">Posts (7d)</div><div style="font-weight:800;font-size:22px;margin:6px 0;color:#1F6FEB">{{sum('posts')}}</div><div class="mini-track"><div class="mini-fill" style="background:#2F80ED" [style.width.%]="share('posts')"></div></div></div>
        <div style="padding:14px;background:#F8FAFF;border-radius:14px"><div class="meta">Comments (7d)</div><div style="font-weight:800;font-size:22px;margin:6px 0;color:#0FA3A3">{{sum('comments')}}</div><div class="mini-track"><div class="mini-fill" style="background:#0FA3A3" [style.width.%]="share('comments')"></div></div></div>
        <div style="padding:14px;background:#F8FAFF;border-radius:14px"><div class="meta">Reactions (7d)</div><div style="font-weight:800;font-size:22px;margin:6px 0;color:#D97706">{{sum('reactions')}}</div><div class="mini-track"><div class="mini-fill" style="background:#F59E0B" [style.width.%]="share('reactions')"></div></div></div>
      </div>
    </div>

    <!-- RIGHT: Online Family list + Recent Activities -->
    <div class="dash-right">
      <div class="card" style="margin-bottom:18px">
        <div class="panel-head" style="margin-bottom:10px"><div><h3 style="margin:0">Online family list</h3><div class="meta">Active family spaces</div></div></div>
        <div class="list compact-scroll" *ngIf="onlineFamilies.length; else noOnline">
          <div class="list-item" *ngFor="let f of onlineFamilies">
            <div style="min-width:0">
              <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{f.name}}</div>
              <div class="meta">{{f.members}} members</div>
            </div>
            <span class="badge" [class.green]="f.onlineCount>0" [class.blue]="f.onlineCount===0">
              <span class="dot"></span>{{f.onlineCount>0 ? (f.onlineCount + ' online') : 'Active'}}
            </span>
          </div>
        </div>
        <ng-template #noOnline><div class="empty">No active family spaces.</div></ng-template>
      </div>

      <div class="card">
        <div class="panel-head"><div><h3>Recent activities</h3><div class="meta">Latest platform actions</div></div></div>
        <div class="list" *ngIf="recentActivities.length; else noAct">
          <div class="activity" *ngFor="let a of recentActivities">
            <div class="activity-icon">•</div>
            <div style="min-width:0">
              <div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{a.action}}</div>
              <div class="meta" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{a.actor?.profile?.displayName || a.actor?.email || 'System'}}<span *ngIf="a.family?.name"> · {{a.family.name}}</span></div>
              <div class="meta">{{a.createdAt | date:'short'}}</div>
            </div>
          </div>
        </div>
        <ng-template #noAct><div class="empty">No recent activities yet.</div></ng-template>
      </div>
    </div>
  </div>



  <!-- Additional analytics (below existing) -->
  <div style="margin-top:14px">
    <div class="panel-head" style="margin-bottom:10px"><div><h3 style="margin:0">More analytics & reporting</h3><div class="meta">Trends, distribution, patterns, and regional activity</div></div></div>

    <div style="margin-bottom:14px">
      <div class="card">
        <div class="panel-head"><div><h3>Line & area trend</h3><div class="meta">Post activity trend (last 30 days)</div></div></div>
        <svg viewBox="0 0 700 260" preserveAspectRatio="none" class="eng-svg">
          <defs>
            <linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2F80ED" stop-opacity="0.35"/><stop offset="100%" stop-color="#2F80ED" stop-opacity="0.02"/></linearGradient>
          </defs>
          <g stroke="#E8EEF6" stroke-width="1">
            <line x1="40" y1="20" x2="680" y2="20"></line><line x1="40" y1="75" x2="680" y2="75"></line><line x1="40" y1="130" x2="680" y2="130"></line><line x1="40" y1="185" x2="680" y2="185"></line><line x1="40" y1="220" x2="680" y2="220"></line>
          </g>
          <g fill="#64748B" font-size="10"><text x="30" y="24" text-anchor="end">{{growthMax}}</text><text x="30" y="134" text-anchor="end">{{Math.round(growthMax/2)}}</text><text x="30" y="224" text-anchor="end">0</text></g>
          <polygon [attr.points]="areaPoints()" fill="url(#areaG)"></polygon>
          <polyline [attr.points]="growthPoints()" fill="none" stroke="#2F80ED" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></polyline>
          <g *ngFor="let g of growth; let i=index">
            <circle [attr.cx]="gx(i)" [attr.cy]="gy(g.posts)" r="4" fill="#1F6FEB"></circle>
            <text [attr.x]="gx(i)" y="245" text-anchor="middle" font-size="10" fill="#475569">{{g.label}}</text>
          </g>
        </svg>
      </div>

          </div>

    <div class="dash-2col" style="margin-bottom:14px">
      <div class="card">
        <div class="panel-head"><div><h3>Pie / donut breakdown</h3><div class="meta">Engagement share and audience split</div></div></div>
        <div class="mix-row">
          <svg viewBox="0 0 120 120" class="donut" style="width:180px;height:180px">
            <circle cx="60" cy="60" r="46" fill="none" stroke="#EDF2F7" stroke-width="16"></circle>
            <circle *ngFor="let s of engagementDonut" cx="60" cy="60" r="46" fill="none" [attr.stroke]="s.color" stroke-width="16" [attr.stroke-dasharray]="s.dash + ' ' + (289 - s.dash)" [attr.stroke-dashoffset]="-s.offset" transform="rotate(-90 60 60)"></circle>
            <text x="60" y="57" text-anchor="middle" font-size="14" font-weight="800" fill="#183B73">{{engTotal}}</text>
            <text x="60" y="72" text-anchor="middle" font-size="8" fill="#64748B">Total</text>
          </svg>
          <div style="flex:1">
            <div class="mix-item"><span class="legend"><span class="dot" style="background:#2F80ED"></span>Posts</span><strong>{{sum('posts')}}</strong><div class="mini-track"><div class="mini-fill" style="background:#2F80ED" [style.width.%]="share('posts')"></div></div></div>
            <div class="mix-item"><span class="legend"><span class="dot" style="background:#0FA3A3"></span>Comments</span><strong>{{sum('comments')}}</strong><div class="mini-track"><div class="mini-fill" style="background:#0FA3A3" [style.width.%]="share('comments')"></div></div></div>
            <div class="mix-item"><span class="legend"><span class="dot" style="background:#F59E0B"></span>Reactions</span><strong>{{sum('reactions')}}</strong><div class="mini-track"><div class="mini-fill" style="background:#F59E0B" [style.width.%]="share('reactions')"></div></div></div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="panel-head"><div><h3>Scatter plot</h3><div class="meta">Posts vs reactions/comments (daily points)</div></div></div>
        <svg viewBox="0 0 700 260" preserveAspectRatio="none" class="eng-svg">
          <g stroke="#E8EEF6" stroke-width="1"><line x1="50" y1="20" x2="680" y2="20"></line><line x1="50" y1="120" x2="680" y2="120"></line><line x1="50" y1="220" x2="680" y2="220"></line><line x1="50" y1="20" x2="50" y2="220"></line></g>
          <g fill="#64748B" font-size="10"><text x="360" y="250" text-anchor="middle">Posts (x)</text><text x="12" y="120" transform="rotate(-90 12 120)" text-anchor="middle">Interactions (y)</text></g>
          <g *ngFor="let d of engagement; let i=index">
            <circle [attr.cx]="scatterX(d.posts)" [attr.cy]="scatterY(d.comments + d.reactions)" r="7" fill="#7C3AED" fill-opacity="0.75"></circle>
            <text [attr.x]="scatterX(d.posts)+9" [attr.y]="scatterY(d.comments + d.reactions)-8" font-size="10" fill="#475569">{{d.label}}</text>
          </g>
        </svg>
      </div>
    </div>

    <div class="dash-2col">
      <div class="card">
        <div class="panel-head"><div><h3>Activity heatmap</h3><div class="meta">Engagement by day and time of day</div></div></div>
        <div class="heatmap">
          <div class="heat-head"></div><div class="heat-head">Night</div><div class="heat-head">Morning</div><div class="heat-head">Afternoon</div><div class="heat-head">Evening</div>
          <ng-container *ngFor="let row of heatmap">
            <div class="heat-day">{{row.day}}</div>
            <div class="heat-cell" *ngFor="let v of row.values" [style.background]="heatColor(v)" [title]="row.day + ': ' + v">{{v}}</div>
          </ng-container>
        </div>
      </div>

      <div class="card">
        <div class="panel-head"><div><h3>Geographic distribution</h3><div class="meta">Top user locations (from profile address)</div></div></div>
        <div *ngIf="geoDistribution.length; else noGeo" class="rank-list">
          <div class="rank-row" *ngFor="let g of geoDistribution">
            <div class="rank-name" [title]="g.label">{{g.label}}</div>
            <div class="rank-bar-wrap"><div class="rank-bar" [style.width.%]="geoMax ? (g.value/geoMax)*100 : 0" style="background:#0FA3A3"></div></div>
            <div class="rank-val">{{g.value}}</div>
          </div>
        </div>
        <ng-template #noGeo><div class="empty">No location data yet. Add profile addresses to see regional distribution.</div></ng-template>
      </div>
    </div>
  </div>
  `,
  styles: [`
    .dash-3col{display:grid;grid-template-columns:20% minmax(0,1fr) 20%;gap:18px;align-items:start}
    .dash-2col{display:grid;grid-template-columns:1fr 1fr;gap:18px}
    .mix-row{display:flex;gap:18px;align-items:center;flex-wrap:wrap}
    .mix-item{display:grid;grid-template-columns:110px 40px 1fr;gap:10px;align-items:center;margin-bottom:10px}
    .rank-list{display:flex;flex-direction:column;gap:10px}
    .rank-row{display:grid;grid-template-columns:minmax(90px,1.2fr) minmax(120px,2fr) 90px;gap:10px;align-items:center}
    .rank-name{font-size:12px;font-weight:600;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .rank-bar-wrap{position:relative;height:10px;background:#EDF2F7;border-radius:999px;overflow:hidden}
    .rank-bar{position:absolute;left:0;top:0;bottom:0;background:#2F80ED;border-radius:999px}
    .rank-bar.online{background:#22C55E;opacity:.9}
    .rank-val{font-size:12px;color:#475569;text-align:right;font-weight:600}
    .dash-left,.dash-mid,.dash-right{min-width:0}
    .donut-wrap{display:flex;justify-content:center;margin:4px 0 14px}
    .donut{width:170px;height:170px;max-width:100%}
    .age-list{display:flex;flex-direction:column;gap:10px}
    .age-row{display:grid;grid-template-columns:72px 1fr 34px;gap:10px;align-items:center}
    .age-label{font-size:12px;color:#475569;font-weight:600;display:flex;align-items:center;gap:6px}
    .age-label .dot{width:8px;height:8px;border-radius:999px;display:inline-block;flex:0 0 8px}
    .age-bar-wrap{height:10px;background:#EDF2F7;border-radius:999px;overflow:hidden}
    .age-bar{height:100%;border-radius:999px;min-width:2px}
    .age-val{font-size:12px;font-weight:700;color:#183B73;text-align:right}
    .eng-svg-wrap{width:100%;overflow:hidden}
    .eng-svg{width:100%;height:300px;display:block}
    .legend{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#475569}
    .legend .dot{width:10px;height:10px;border-radius:999px;display:inline-block}
    .mini-track{height:8px;background:#E8EEF6;border-radius:999px;overflow:hidden}
    .mini-fill{height:100%;border-radius:999px}
    .compact-scroll{max-height:220px;overflow-y:auto;padding-right:4px}
    .compact-scroll .list-item{padding:8px 0}
    .stack-bars{height:220px;display:flex;flex-direction:column-reverse;gap:2px;width:52px;margin:0 auto}
    .stack-seg{width:100%;min-height:2px;border-radius:4px}
    .heatmap{display:grid;grid-template-columns:70px repeat(4,1fr);gap:8px;align-items:center}
    .heat-head{font-size:11px;color:#64748B;font-weight:700;text-align:center}
    .heat-day{font-size:12px;color:#334155;font-weight:600}
    .heat-cell{height:34px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#183B73}
    .mix-row{display:flex;gap:18px;align-items:center;flex-wrap:wrap}
    .mix-item{display:grid;grid-template-columns:110px 40px 1fr;gap:10px;align-items:center;margin-bottom:10px}
    .rank-list{display:flex;flex-direction:column;gap:10px}
    .rank-row{display:grid;grid-template-columns:minmax(90px,1.2fr) minmax(120px,2fr) 60px;gap:10px;align-items:center}
    .rank-name{font-size:12px;font-weight:600;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .rank-bar-wrap{position:relative;height:10px;background:#EDF2F7;border-radius:999px;overflow:hidden}
    .rank-bar{position:absolute;left:0;top:0;bottom:0;background:#2F80ED;border-radius:999px}
    .rank-val{font-size:12px;color:#475569;text-align:right;font-weight:600}
    @media (max-width: 1200px){ .dash-3col,.dash-2col{grid-template-columns:1fr; } .eng-svg{height:240px} .mix-item{grid-template-columns:90px 34px 1fr} .rank-row{grid-template-columns:1fr;} }
  `]
})
export class AdminPage implements OnInit {
  dashboard: any;
  error = '';
  stats = { users: 0, families: 0, posts: 0, media: 0 };
  ageSegmentation: { label: string; value: number }[] = [];
  engagement: { label: string; posts: number; comments: number; reactions: number }[] = [];
  onlineFamilies: any[] = [];
  recentActivities: any[] = [];
  Math = Math;
  ageColors = ['#2F80ED','#0FA3A3','#F59E0B','#7C3AED','#EF4444','#14B8A6','#64748B','#94A3B8'];
  heatmap: any[] = [];
  growth: any[] = [];
  geoDistribution: any[] = [];

  constructor(private api: ApiService, public lang: LanguageService) {}

  get ageMax() { return Math.max(1, ...this.ageSegmentation.map(a => a.value)); }
  get totalAge() { return this.ageSegmentation.reduce((n,a)=>n + (Number(a.value)||0), 0); }
  get ageDonut() {
    const total = this.totalAge || 1;
    const circ = 289; // 2*pi*46
    let offset = 0;
    return this.ageSegmentation.map((a, i) => {
      const dash = (a.value / total) * circ;
      const seg = { dash, offset, color: this.ageColors[i % this.ageColors.length] };
      offset += dash;
      return seg;
    });
  }
  get engMax() {
    const vals = this.engagement.flatMap(d => [d.posts, d.comments, d.reactions, d.posts + d.comments + d.reactions]);
    return Math.max(5, ...vals);
  }
  sum(key: 'posts'|'comments'|'reactions') { return this.engagement.reduce((n, d:any) => n + (Number(d[key]) || 0), 0); }
  get engTotal() { return this.sum('posts') + this.sum('comments') + this.sum('reactions'); }
  share(key: 'posts'|'comments'|'reactions') {
    const total = this.engTotal;
    return total ? (this.sum(key) / total) * 100 : 0;
  }
  get engagementDonut() {
    const total = this.engTotal || 1; const circ = 289; let offset = 0;
    const items = [
      { value: this.sum('posts'), color: '#2F80ED' },
      { value: this.sum('comments'), color: '#0FA3A3' },
      { value: this.sum('reactions'), color: '#F59E0B' },
    ];
    return items.map(it => { const dash = (it.value/total)*circ; const seg={...it,dash,offset}; offset+=dash; return seg; });
  }
  get familyMax() { return Math.max(1, ...this.onlineFamilies.map((f:any)=>Number(f.members)||0)); }
  get growthMax() { return Math.max(5, ...this.growth.map((g:any)=>Number(g.posts)||0)); }
  gx(i:number){ const n=Math.max(1,this.growth.length-1); return 50 + (i*(620/n)); }
  gy(v:number){ return 220 - ((Math.max(0,v)/this.growthMax)*200); }
  growthPoints(){ return this.growth.map((g:any,i:number)=>`${this.gx(i)},${this.gy(g.posts||0)}`).join(' '); }
  areaPoints(){ if(!this.growth.length) return ''; const pts=this.growth.map((g:any,i:number)=>`${this.gx(i)},${this.gy(g.posts||0)}`).join(' '); return `50,220 ${pts} ${this.gx(this.growth.length-1)},220`; }
  stackPct(d:any,key:string){ const total=Math.max(1,(+d.posts||0)+(+d.comments||0)+(+d.reactions||0)); return ((+d[key]||0)/total)*100; }
  scatterX(v:number){ const max=Math.max(5,...this.engagement.map((d:any)=>+d.posts||0)); return 60 + ((Math.max(0,v)/max)*600); }
  scatterY(v:number){ const max=Math.max(5,...this.engagement.map((d:any)=>(+d.comments||0)+(+d.reactions||0))); return 220 - ((Math.max(0,v)/max)*190); }
  heatColor(v:number){ const max=Math.max(1,...this.heatmap.flatMap((r:any)=>r.values||[])); const t=v/max; if(t<=0) return '#F1F5F9'; if(t<0.25) return '#D9ECFF'; if(t<0.5) return '#9EC5FF'; if(t<0.75) return '#4F9BFF'; return '#1F6FEB'; }
  get geoMax(){ return Math.max(1,...this.geoDistribution.map((g:any)=>+g.value||0)); }
  barX(i: number) { return 50 + i * 90; }
  barY(v: number) { const h = this.barH(v); return 240 - h; }
  barH(v: number) { return (Math.max(0, v) / this.engMax) * 220; }
  trendY(d: any) { const t = (Number(d.posts)||0)+(Number(d.comments)||0)+(Number(d.reactions)||0); return 240 - (t / this.engMax) * 220; }
  trendPoints() { return this.engagement.map((d, i) => `${this.barX(i)+37},${this.trendY(d)}`).join(' '); }

  ngOnInit() { this.load(); }
  load() {
    this.error = '';
    this.api.get<any>('/api/v1/admin/dashboard').subscribe({
      next: (r) => {
        this.dashboard = r;
        this.stats = { users: r.users || 0, families: r.families || 0, posts: r.posts || 0, media: r.media || 0 };
        this.ageSegmentation = r.ageSegmentation || [];
        this.engagement = r.engagement || [];
        this.onlineFamilies = r.onlineFamilies || [];
        this.recentActivities = r.recentActivities || [];
        this.heatmap = r.heatmap || [];
        this.growth = r.growth || [];
        this.geoDistribution = r.geoDistribution || [];
      },
      error: (e) => this.error = e?.error?.message || e?.error?.error?.message || 'Admin access required'
    });
  }
}
