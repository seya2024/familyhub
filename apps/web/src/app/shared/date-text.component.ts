import { Component, Input, OnChanges, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CalendarConfigService } from '../core/calendar-config.service';
import { ETH_MONTHS_AM, isoToEth, parseIsoDate } from './ethiopian-date';

/** Displays a date in EC or GC based on system calendar config. Input is Gregorian ISO. */
@Component({
  selector: 'app-date-text',
  standalone: true,
  imports: [CommonModule],
  template: `<span>{{formatted()}}</span>`
})
export class DateTextComponent implements OnInit, OnChanges {
  @Input() value: string | null | undefined;
  @Input() modeOverride?: 'ethiopian'|'gregorian';
  constructor(public cal: CalendarConfigService) {}
  ngOnInit(){ this.cal.load(); this.cal.modeChanges().subscribe(()=>{}); }
  ngOnChanges(){}
  formatted(): string {
    const v = String(this.value || '').slice(0,10);
    const g = parseIsoDate(v);
    if (!g) return v || '—';
    const mode = this.modeOverride || this.cal.mode;
    if (mode === 'gregorian') return v;
    const e = isoToEth(v);
    if (!e) return v;
    return `${e.day} ${ETH_MONTHS_AM[e.month-1]} ${e.year} (EC)`;
  }
}
