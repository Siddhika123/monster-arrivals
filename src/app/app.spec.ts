import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService, GuestAccount } from './core/auth.service';

const HONESTY_LINE =
  'Coding challenge by Siddhika Seth. Not an official Monster Reservations Group site.';

const GUEST: GuestAccount = { uid: 'user-a', email: 'guest@example.com', displayName: null };

/** A signed-in AuthService that never touches Firebase. */
class FakeAuthService {
  readonly user = signal<GuestAccount | null>(GUEST);
  signedOut = false;

  whenReady(): Promise<GuestAccount | null> {
    return Promise.resolve(this.user());
  }

  async signOut(): Promise<void> {
    this.signedOut = true;
    this.user.set(null);
  }
}

describe('App', () => {
  let auth: FakeAuthService;

  beforeEach(() => {
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), { provide: AuthService, useValue: auth }],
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
      expect(page.querySelector('header img')?.getAttribute('alt')).toBe('Monster Reservations Group');
      expect(page.querySelector('main h1')).not.toBeNull();
      expect(page.querySelector('footer')?.textContent?.trim()).toBe(HONESTY_LINE);
    });
  }

  it('shows who is signed in, and signing out leads to the sign-in screen', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/flight');
    await fixture.whenStable();
    const header = (fixture.nativeElement as HTMLElement).querySelector('header')!;
    expect(header.textContent).toContain('Signed in as guest@example.com');

    header.querySelector('button')!.click();
    await fixture.whenStable();

    expect(auth.signedOut).toBe(true);
    expect(router.url).toBe('/sign-in');
    expect(header.textContent).not.toContain('Signed in as');
  });
});
