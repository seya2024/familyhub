import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
@Component({ standalone:true, imports:[CommonModule], template:`
<div class="card" style="max-width:980px">
  <div class="panel-head"><div><h2 style="margin:0 0 6px">Subscription Managemnt</h2><div class="meta">Manage family space subscription plans and billing configuration.</div></div><span class="pill">Admin</span></div>
  <div class="empty" style="text-align:left">Subscription management is configured here. Plans are managed via system lookups.</div>
</div>` })
export class SubscriptionsPage {}
