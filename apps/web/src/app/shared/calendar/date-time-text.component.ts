import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CalendarConfigService } from './calendar-config.service';
import { ETH_MONTHS_AM, isoToEth, parseIsoDate } from './ethiopian-calendar';

/** Displays a datetime in EC or GC based on system calendar config. Input is Gregorian ISO/datetime. */
@Component({
  selector: 'app-date-time-text',
  standalone: true,
  imports: [CommonModule],
  template: `<span>{{formatted()}}</span>`
})
export class DateTimeTextComponent implements OnInit {
  @Input() value: string | null | undefined;
  constructor(public cal: CalendarConfigService) {}
  ngOnInit(){ this.cal.load(); this.cal.modeChanges().subscribe(()=>{}); }
  formatted(): string {
    const raw = String(this.value || '');
    if (!raw) return '—';
    const d = new Date(raw);
    if (isNaN(d.getTime())) return raw;
    const hh = String(d.getHours()).padStart(2,'0');
    const mm = String(d.getMinutes()).padStart(2,'0');
    const time = `${hh}:${mm}`;
    const iso = raw.slice(0,10);
    const g = parseIsoDate(iso);
    if (!g) return raw;
    if ((this.cal.mode || 'ethiopian') === 'gregorian') return `${iso} ${time}`;
    const e = isoToEth(iso);
    if (!e) return `${iso} ${time}`;
    return `${e.day} ${ETH_MONTHS_AM[e.month-1]} ${e.year} ${time}`;
  }
}
