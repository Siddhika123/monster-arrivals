import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { DateAdapter } from '@angular/material/core';
import { MatCalendar } from '@angular/material/datepicker';
import { AppIcon } from '../shell/icon';

/**
 * The calendar's month header: previous month, the month shown, next month.
 *
 * It replaces Material's header, whose month button shows "DEC 2026" but is
 * named "Choose month and year". Voice-control users say what they see, so a
 * button named differently can't be tapped by voice. Arrival dates are at
 * most a year away, so stepping through months is enough.
 */
@Component({
  selector: 'app-calendar-header',
  imports: [AppIcon, MatIconButton],
  template: `
    <button
      matIconButton
      type="button"
      aria-label="Previous month"
      [disabled]="!canGoBack()"
      disabledInteractive
      (click)="move(-1)"
    >
      <app-icon name="chevron-left" />
    </button>
    <p class="month" aria-live="polite">{{ month() }}</p>
    <button
      matIconButton
      type="button"
      aria-label="Next month"
      [disabled]="!canGoForward()"
      disabledInteractive
      (click)="move(1)"
    >
      <app-icon name="chevron-right" />
    </button>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-sm) var(--space-sm) 0;
    }

    .month {
      font-weight: 700;
    }
  `,
})
export class CalendarHeader<D> {
  private readonly calendar = inject<MatCalendar<D>>(MatCalendar);
  private readonly adapter = inject<DateAdapter<D>>(DateAdapter);

  protected readonly month = signal('');
  protected readonly canGoBack = signal(true);
  protected readonly canGoForward = signal(true);

  constructor() {
    this.update();
    this.calendar.stateChanges.pipe(takeUntilDestroyed()).subscribe(() => this.update());
  }

  protected move(months: 1 | -1): void {
    if (months === 1 ? !this.canGoForward() : !this.canGoBack()) {
      return;
    }
    this.calendar.activeDate = this.adapter.addCalendarMonths(this.calendar.activeDate, months);
  }

  private update(): void {
    const { activeDate, minDate, maxDate } = this.calendar;
    this.month.set(this.adapter.format(activeDate, 'MMMM yyyy'));
    this.canGoBack.set(!minDate || !this.sameMonth(activeDate, minDate));
    this.canGoForward.set(!maxDate || !this.sameMonth(activeDate, maxDate));
  }

  private sameMonth(a: D, b: D): boolean {
    return (
      this.adapter.getYear(a) === this.adapter.getYear(b) &&
      this.adapter.getMonth(a) === this.adapter.getMonth(b)
    );
  }
}
