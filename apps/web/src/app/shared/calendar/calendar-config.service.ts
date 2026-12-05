import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ApiService } from '../../core/api.service';

export type CalendarMode = 'ethiopian' | 'gregorian';

@Injectable({ providedIn: 'root' })
export class CalendarConfigService {
  private mode$ = new BehaviorSubject<CalendarMode>('ethiopian');
  private secondary$ = new BehaviorSubject<CalendarMode>('gregorian');
  private loaded = false;

  constructor(private api: ApiService) {}

  get mode() { return this.mode$.value; }
  get secondary() { return this.secondary$.value; }
  modeChanges() { return this.mode$.asObservable(); }

  /** Load from public system config (admin-managed). Safe to call many times. */
  load(force = false) {
    if (this.loaded && !force) return;
    this.loaded = true;
    this.api.get<any[]>('/api/v1/system-config/public').subscribe({
      next: (rows) => {
        const list = Array.isArray(rows) ? rows : [];
        const p = list.find((r: any) => r.key === 'localization.calendar_system');
        const s = list.find((r: any) => r.key === 'localization.secondary_calendar_system');
        const pv = String(p?.value ?? '').toLowerCase();
        const sv = String(s?.value ?? '').toLowerCase();
        this.mode$.next((pv === 'gregorian' || pv === 'gc' || pv === 'ge') ? 'gregorian' : 'ethiopian');
        this.secondary$.next((sv === 'ethiopian' || sv === 'ec' || sv === 'et') ? 'ethiopian' : 'gregorian');
      },
      error: () => { /* keep defaults */ }
    });
  }

  /** Allow immediate local override after admin saves settings. */
  setMode(mode: CalendarMode) { this.mode$.next(mode); }
}
