import { Component, EventEmitter, HostListener, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ETH_MONTHS_AM, ethMonthDays, ethToIso, gregToEth, isoToEth, todayEth } from './ethiopian-date';

/**
 * Reusable Ethiopian/Gregorian date picker.
 * - Default mode from system config: localization.calendar_system (ethiopian/gregorian).
 * - Stores/emits Gregorian ISO (YYYY-MM-DD) so DB remains Gregorian.
 * - Provides selectable calendar-grid UI for Ethiopian dates.
 */
@Component({
  selector: 'app-date-input',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div style="position:relative">
    <div class="row" style="gap:6px">
      <input class="input" [readonly]="mode==='ethiopian'" [type]="mode==='ethiopian' ? 'text' : 'date'"
        [value]="mode==='ethiopian' ? displayValue() : (value || '')"
        (click)="mode==='ethiopian' && toggle()" (focus)="mode==='ethiopian' && open=true"
        (ngModelChange)="onGreg($event)" [ngModel]="mode==='ethiopian' ? displayValue() : (value || '')"
        [placeholder]="mode==='ethiopian' ? 'Select Ethiopian date' : ''" [max]="max || null" [min]="min || null"
        style="padding:8px 10px;font-size:12px;cursor:pointer">
      <button *ngIf="value" type="button" class="btn btn-secondary" (click)="clear()" style="padding:6px 10px;font-size:12px">Clear</button>
    </div>
    <div class="meta" style="font-size:11px;margin-top:4px">
      <span *ngIf="mode==='ethiopian'">EC Calendar <span *ngIf="value">· GC: {{value}}</span></span>
      <span *ngIf="mode!=='ethiopian' && value">EC: {{ethLabelFromIso(value)}}</span>
    </div>

    <div *ngIf="open && mode==='ethiopian'" class="card" style="position:absolute;z-index:30;top:44px;left:0;width:320px;padding:10px;margin:0;box-shadow:0 10px 30px rgba(0,0,0,.12)">
      <div class="row" style="justify-content:space-between;gap:6px;margin-bottom:8px">
        <button type="button" class="btn btn-secondary" style="padding:4px 8px;font-size:12px" (click)="prevMonth()"><</button>
        <div style="font-weight:700;font-size:13px">{{months[viewMonth-1]}} {{viewYear}}</div>
        <button type="button" class="btn btn-secondary" style="padding:4px 8px;font-size:12px" (click)="nextMonth()">></button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:11px;color:#64748b;margin-bottom:4px">
        <div *ngFor="let w of weekDays">{{w}}</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center">
        <div *ngFor="let blank of blanks"></div>
        <button type="button" *ngFor="let d of days" (click)="selectDay(d)"
          [style.background]="isSelected(d) ? '#0f172a' : '#fff'"
          [style.color]="isSelected(d) ? '#fff' : '#0f172a'"
          [style.border]="isToday(d) && !isSelected(d) ? '1px solid #0f172a' : '1px solid #e5e7eb'"
          style="padding:6px 0;border-radius:8px;font-size:12px;cursor:pointer">{{d}}</button>
      </div>
      <div class="row" style="justify-content:space-between;margin-top:8px;gap:6px">
        <button type="button" class="btn btn-secondary" style="padding:4px 8px;font-size:11px" (click)="goToday()">Today</button>
        <button type="button" class="btn btn-secondary" style="padding:4px 8px;font-size:11px" (click)="open=false">Close</button>
      </div>
    </div>
  </div>
  `
})
export class DateInputComponent implements OnInit, OnChanges {
  @Input() value: string | null | undefined = '';
  @Output() valueChange = new EventEmitter<string>();
  @Input() max?: string;
  @Input() min?: string;
  mode: 'ethiopian' | 'gregorian' = 'ethiopian';
  secondary: 'ethiopian' | 'gregorian' = 'gregorian';
  open = false;
  months = ETH_MONTHS_AM;
  weekDays = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  viewYear = todayEth().year;
  viewMonth = todayEth().month;
  days: number[] = [];
  blanks: number[] = [];

  constructor(private cal: CalendarConfigService) {}

  ngOnInit() { this.cal.load(); this.applyMode(); this.cal.modeChanges().subscribe(() => this.applyMode()); this.syncView(); }
  ngOnChanges(changes: SimpleChanges) { if (changes['value']) this.syncView(); }

  loadConfig() {
    this.api.get<any[]>('/api/v1/system-config/public').subscribe({
      next: (rows) => {
        const list = Array.isArray(rows) ? rows : [];
        const p = list.find((r: any) => r.key === 'localization.calendar_system');
        const s = list.find((r: any) => r.key === 'localization.secondary_calendar_system');
        const pv = String(p?.value ?? '').toLowerCase();
        const sv = String(s?.value ?? '').toLowerCase();
        this.mode = (pv === 'gregorian' || pv === 'ge' || pv === 'gc') ? 'gregorian' : 'ethiopian';
        this.secondary = (sv === 'ethiopian' || sv === 'ec' || sv === 'et') ? 'ethiopian' : 'gregorian';
      },
      error: () => { this.mode = 'ethiopian'; this.secondary = 'gregorian'; }
    });
  }

  syncView() {
    const eth = isoToEth(this.value || undefined) || todayEth();
    this.viewYear = eth.year; this.viewMonth = eth.month;
    this.buildGrid();
  }

  buildGrid() {
    const count = ethMonthDays(this.viewYear, this.viewMonth);
    this.days = Array.from({ length: count }, (_, i) => i + 1);
    // weekday of 1st day of EC month (convert to Gregorian then get day)
    const g = ethToIso({ year: this.viewYear, month: this.viewMonth, day: 1 });
    const dt = new Date(g + 'T00:00:00Z');
    const firstDow = dt.getUTCDay(); // 0 Sun
    this.blanks = Array.from({ length: firstDow }, (_, i) => i);
  }

  toggle() { this.open = !this.open; if (this.open) this.syncView(); }
  prevMonth() { if (this.viewMonth === 1) { this.viewMonth = 13; this.viewYear--; } else this.viewMonth--; this.buildGrid(); }
  nextMonth() { if (this.viewMonth === 13) { this.viewMonth = 1; this.viewYear++; } else this.viewMonth++; this.buildGrid(); }
  selectDay(d: number) {
    const iso = ethToIso({ year: this.viewYear, month: this.viewMonth, day: d });
    this.value = iso; this.valueChange.emit(iso); this.open = false;
  }
  clear() { this.value = ''; this.valueChange.emit(''); this.open = false; }
  goToday() { const t = todayEth(); this.viewYear = t.year; this.viewMonth = t.month; this.buildGrid(); }
  isSelected(d: number) { const e = isoToEth(this.value || undefined); return !!e && e.year===this.viewYear && e.month===this.viewMonth && e.day===d; }
  isToday(d: number) { const t = todayEth(); return t.year===this.viewYear && t.month===this.viewMonth && t.day===d; }
  isDisabled(d: number) {
    const iso = ethToIso({ year: this.viewYear, month: this.viewMonth, day: d });
    if (this.min && iso < this.min) return true;
    if (this.max && iso > this.max) return true;
    return false;
  }
  displayValue() { const e = isoToEth(this.value || undefined); return e ? `${e.day} ${this.months[e.month-1]} ${e.year}` : ''; }
  ethLabelFromIso(iso: string) { const e = isoToEth(iso); return e ? `${e.day} ${this.months[e.month-1]} ${e.year}` : '—'; }
  onGreg(v: string) { this.value = v || ''; this.valueChange.emit(this.value); }
  @HostListener('document:click', ['$event']) onDocClick(ev: MouseEvent) {
    const el = ev.target as HTMLElement;
    if (!el.closest('app-date-input')) this.open = false;
  }
}
