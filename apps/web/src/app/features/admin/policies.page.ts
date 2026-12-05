import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
@Component({ standalone:true, imports:[CommonModule], template:`
<div class="card" style="max-width:980px">
  <div class="panel-head"><div><h2 style="margin:0 0 6px">Applicable Polices</h2><div class="meta">Manage applicable policies and terms for the platform.</div></div><span class="pill">Admin</span></div>
  <div class="empty" style="text-align:left">This section is ready for configuration. Add your applicable polices content here.</div>
</div>` })
export class PoliciesPage {}
