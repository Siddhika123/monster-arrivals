import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { authGuard, skipSignInGuard } from './auth.guard';
import { AuthService, GuestAccount } from './auth.service';

@Component({ template: '' })
class BlankScreen {}

const GUEST: GuestAccount = { uid: 'user-a', email: 'guest@example.com', displayName: null };

/** An AuthService whose session restore finishes only when the test says so. */
class FakeAuthService {
  private finishRestore!: (user: GuestAccount | null) => void;
  private readonly restored = new Promise<GuestAccount | null>(
    (resolve) => (this.finishRestore = resolve),
  );

  whenReady(): Promise<GuestAccount | null> {
    return this.restored;
  }

  restore(user: GuestAccount | null): void {
    this.finishRestore(user);
  }
}

describe('authGuard', () => {
  let auth: FakeAuthService;
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'sign-in', component: BlankScreen },
          { path: 'flight', component: BlankScreen, canActivate: [authGuard] },
          { path: 'done', component: BlankScreen, canActivate: [authGuard] },
        ]),
        { provide: AuthService, useValue: auth },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  it('waits for the session to be restored, then opens the form for a signed-in guest', async () => {
    const navigation = harness.navigateByUrl('/flight');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(router.url).toBe('/');

    auth.restore(GUEST);
    await navigation;

    expect(router.url).toBe('/flight');
  });

  it('sends a signed-out guest from the done screen to sign-in, remembering the done screen', async () => {
    auth.restore(null);
    await harness.navigateByUrl('/done');

    expect(router.url).toBe('/sign-in?next=done');
  });

  it('sends a signed-out guest from the form to sign-in, remembering the form', async () => {
    auth.restore(null);
    await harness.navigateByUrl('/flight');

    expect(router.url).toBe('/sign-in?next=flight');
  });
});

describe('skipSignInGuard', () => {
  let auth: FakeAuthService;
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'sign-in', component: BlankScreen, canActivate: [skipSignInGuard] },
          { path: 'flight', component: BlankScreen },
          { path: 'done', component: BlankScreen },
        ]),
        { provide: AuthService, useValue: auth },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  it('sends a signed-in guest straight to the screen they asked for', async () => {
    auth.restore(GUEST);
    await harness.navigateByUrl('/sign-in?next=done');

    expect(router.url).toBe('/done');
  });

  it('sends a signed-in guest with an unknown return key to the form', async () => {
    auth.restore(GUEST);
    await harness.navigateByUrl('/sign-in?next=//evil.com');

    expect(router.url).toBe('/flight');
  });

  it('shows the sign-in screen to a signed-out guest', async () => {
    auth.restore(null);
    await harness.navigateByUrl('/sign-in?next=done');

    expect(router.url).toBe('/sign-in?next=done');
  });
});
