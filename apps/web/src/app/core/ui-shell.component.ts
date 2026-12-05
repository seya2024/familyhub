import { CommonModule } from '@angular/common';
import { Component, HostListener } from '@angular/core';
import { UiService } from './ui.service';

/** Global toast notifications and confirmation modal. */
@Component({
  selector: 'ui-shell',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="toast-wrap" aria-live="polite">
    <div *ngFor="let t of ui.toasts()" class="toast" [class.success]="t.type==='success'" [class.error]="t.type==='error'" [class.warning]="t.type==='warning'" [class.info]="t.type==='info'">
      <div class="toast-icon">{{icon(t.type)}}</div>
      <div style="flex:1">
        <div class="toast-title">{{t.title}}</div>
        <div class="toast-msg" *ngIf="t.message">{{t.message}}</div>
      </div>
      <button class="toast-close" (click)="ui.dismiss(t.id)">×</button>
    </div>
  </div>

  <div class="modal-backdrop" *ngIf="ui.confirmState() as c" (click)="ui.closeConfirm(false)">
    <div class="modal" (click)="$event.stopPropagation()">
      <div class="modal-icon" [class.danger]="c.tone==='danger'">{{c.tone==='danger' ? '!' : '?'}}</div>
      <h3 style="margin:0 0 8px 0;font-size:20px">{{c.title}}</h3>
      <p class="muted" style="margin:0;line-height:1.7">{{c.message}}</p>
      <div class="row" style="justify-content:flex-end;margin-top:22px">
        <button class="btn btn-secondary" (click)="ui.closeConfirm(false)">{{c.cancelText || 'Cancel'}}</button>
        <button class="btn" [class.btn-primary]="c.tone!=='danger'" [style.background]="c.tone==='danger' ? '#DC2626' : null" [style.color]="c.tone==='danger' ? '#fff' : null" (click)="ui.closeConfirm(true)">{{c.confirmText || 'Confirm'}}</button>
      </div>
    </div>
  </div>
  `
})
export class UiShellComponent {
  constructor(public ui: UiService) {}
  icon(type: string) { return ({ success: '✓', error: '!', warning: '⚠', info: 'i' } as any)[type] || 'i'; }
  @HostListener('document:keydown.escape') onEscape() { if (this.ui.confirmState()) this.ui.closeConfirm(false); }
}
