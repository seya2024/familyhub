import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';

/** Global chat page: pick a family space to open its messages. */
@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="page-header">
    <div>
      <div class="eyebrow">Messaging</div>
      <h1 class="page-title" style="font-size:30px">Chat</h1>
      <p class="page-subtitle">Real-time family conversations. Pick a family space to start chatting.</p>
    </div>
  </div>

  <div class="grid grid-3">
    <div class="card card-hover" *ngFor="let f of families" style="padding:20px">
      <div class="row" style="justify-content:space-between;align-items:flex-start">
        <div>
          <div style="font-weight:800;font-size:16px">{{f.name}}</div>
          <div class="meta" style="margin-top:4px">{{f.description || 'Private family space'}}</div>
        </div>
        <span class="pill">{{f.myRole || 'member'}}</span>
      </div>
      <div class="row" style="margin-top:16px;gap:8px">
        <a class="btn btn-primary btn-sm" [routerLink]="['/families', f.id, 'messages']">💬 Open chat</a>
        <a class="btn btn-secondary btn-sm" [routerLink]="['/families', f.id]">Open space</a>
      </div>
    </div>
  </div>
  <div *ngIf="!families.length" class="card"><div class="empty">No family spaces yet. Join or create a family space to start chatting.</div></div>
  `
})
export class ChatPage implements OnInit {
  families: any[] = [];
  constructor(private api: ApiService) {}
  ngOnInit() { this.api.get<any[]>('/api/v1/families').subscribe({ next: (r) => this.families = r || [], error: () => this.families = [] }); }
}
