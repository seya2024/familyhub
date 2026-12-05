import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DateInputComponent } from './date-input.component';

/**
 * Reusable date+time input.
 * - Date part uses config-driven Ethiopian/Gregorian picker (stores Gregorian).
 * - Time part uses native input[type=time] with optional min/max validation.
 * - Emits Gregorian ISO datetime string: YYYY-MM-DDTHH:mm (or '' when incomplete/cleared).
 */
@Component({
  selector: 'app-date-time-input',
  standalone: true,
  imports: [CommonModule, FormsModule, DateInputComponent],
  template: `
    <div class="stack" style="gap:6px">
      <app-date-input [value]="datePart" (valueChange)="onDate($event)"></app-date-input>
      <div class="row" style="gap:6px;align-items:center">
        <input class="input" type="time" [ngModel]="timePart" (ngModelChange)="onTime($event)" [min]="minTime || null" [max]="maxTime || null" style="padding:8px 10px;font-size:12px;max-width:160px">
        <span class="meta" style="font-size:11px" *ngIf="minTime || maxTime">Allowed: {{minTime || '00:00'}} - {{maxTime || '23:59'}}</span>
      </div>
      <div class="meta" style="font-size:11px" *ngIf="value">Saved (GC): {{value}}</div>
      <div class="meta" style="font-size:11px;color:#b91c1c" *ngIf="timeError">{{timeError}}</div>
    </div>
  `
})
export class DateTimeInputComponent implements OnInit, OnChanges {
  @Input() value: string | null | undefined = ''; // Gregorian ISO datetime or date
  @Output() valueChange = new EventEmitter<string>();
  @Input() minTime?: string;
  @Input() maxTime?: string;
  datePart = '';
  timePart = '00:00';
  timeError = '';

  ngOnInit() { this.sync(); }
  ngOnChanges(changes: SimpleChanges) { if (changes['value']) this.sync(); }

  sync() {
    const v = String(this.value || '');
    if (!v) { this.datePart = ''; this.timePart = this.timePart || '00:00'; return; }
    const m = v.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))/);
    if (m) { this.datePart = m[1]; this.timePart = m[2]; }
    else { this.datePart = v.slice(0,10); }
  }

  onDate(d: string) { this.datePart = d || ''; this.emitCombined(); }
  onTime(t: string) {
    this.timeError = '';
    const time = t || '';
    if (time && ((this.minTime && time < this.minTime) || (this.maxTime && time > this.maxTime))) {
      this.timeError = 'Time is outside the allowed range.';
      return; // guard before composing
    }
    this.timePart = time;
    this.emitCombined();
  }

  emitCombined() {
    if (!this.datePart) { this.value = ''; this.valueChange.emit(''); return; }
    const time = this.timePart || '00:00';
    const iso = `${this.datePart}T${time}`;
    this.value = iso;
    this.valueChange.emit(iso);
  }
}
