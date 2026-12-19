import { TestBed } from '@angular/core/testing';
import { SiteFooter } from './site-footer';

describe('SiteFooter', () => {
  it('shows the honesty line', async () => {
    const fixture = TestBed.createComponent(SiteFooter);
    await fixture.whenStable();

    const footer = fixture.nativeElement.querySelector('footer') as HTMLElement;
    expect(footer.textContent?.trim()).toBe(
      'Coding challenge by Siddhika Seth. Not an official Monster Reservations Group site.',
    );
  });
});
