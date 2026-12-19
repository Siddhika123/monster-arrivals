import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

const HONESTY_LINE =
  'Coding challenge by Siddhika Seth. Not an official Monster Reservations Group site.';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    });
  });

  it('has a polite live region in the page from the first render', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect(document.querySelector('[aria-live="polite"]')).not.toBeNull();
  });

  for (const url of ['/sign-in', '/sign-in/finish', '/flight', '/done']) {
    it(`shows the header, the screen and the honesty footer on ${url}`, async () => {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl(url);
      await fixture.whenStable();

      const page = fixture.nativeElement as HTMLElement;
      expect(page.querySelector('header')?.textContent).toContain('Monster Reservations Group');
      expect(page.querySelector('main h1')).not.toBeNull();
      expect(page.querySelector('footer')?.textContent?.trim()).toBe(HONESTY_LINE);
    });
  }
});
