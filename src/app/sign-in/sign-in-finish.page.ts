import { Component, computed, DOCUMENT, ElementRef, inject, signal, viewChild } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatInput, MatLabel } from '@angular/material/input';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorCode } from '../core/error-code';
import { revealAllErrors } from '../core/error-timing';
import { GuestStorage } from '../core/guest-storage.service';
import { NextKey, resolveNextRoute, toNextKey } from '../core/next-route';
import { SignInMessage, signInMessage } from './auth-messages';
import { EmailModel, emailSchema, firstErrorMessage } from './email-field';
import { SignInScreenState } from './sign-in.page';
import { SignInNotice } from './sign-in-notice';

/**
 * - working: signing in with the email this browser saved.
 * - confirm: this browser has no saved email (the link opened in another
 *   browser or app), or the last try needs a fix or a retry.
 * - failed: the link can't be used any more; offer a new one.
 */
type FinishStep = 'working' | 'confirm' | 'failed';

/** Where the link from the sign-in email lands. */
@Component({
  selector: 'app-sign-in-finish-page',
  imports: [FormRoot, FormField, MatButton, MatError, MatFormField, MatInput, MatLabel, SignInNotice],
  templateUrl: './sign-in-finish.page.html',
  styleUrl: './sign-in.page.scss',
})
export class SignInFinishPage {
  private readonly auth = inject(AuthService);
  private readonly storage = inject(GuestStorage);
  private readonly router = inject(Router);
  private readonly next: NextKey;
  private readonly link: string;

  private readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');

  protected readonly step = signal<FinishStep>('working');
  protected readonly message = signal<SignInMessage | null>(null);

  protected readonly emailForm = form(signal<EmailModel>({ email: '' }), emailSchema, {
    submission: {
      action: async (fields) => {
        const address = fields().value().email.trim();
        await (this.step() === 'failed' ? this.sendNewLink(address) : this.signIn(address));
        return undefined;
      },
      onInvalid: (fields) => {
        revealAllErrors(fields);
        this.emailInput()?.nativeElement.focus();
      },
    },
  });
  protected readonly emailError = computed(() => firstErrorMessage(this.emailForm.email));

  constructor() {
    const route = inject(ActivatedRoute).snapshot;
    const key = route.queryParamMap.get('next');
    this.next = toNextKey(key);
    this.link = signInLinkFrom(inject(DOCUMENT).location.origin, route.queryParams);
    void this.start();
  }

  private async start(): Promise<void> {
    // Already signed in: the link was opened a second time. Treat it as done.
    if (await this.auth.whenReady()) {
      await this.openNextScreen();
      return;
    }
    if (!this.auth.isSignInLink(this.link)) {
      await this.router.navigate(['/sign-in'], {
        queryParams: { next: this.next },
        replaceUrl: true,
      });
      return;
    }
    const savedEmail = this.storage.loadSignInEmail();
    if (savedEmail) {
      await this.signIn(savedEmail, true);
    } else {
      this.step.set('confirm');
    }
  }

  /** `saved` is true for the address this browser kept when a link was requested here. */
  private async signIn(address: string, saved = false): Promise<void> {
    this.message.set(null);
    try {
      await this.auth.finishSignInLink(address, this.link);
      this.storage.clearSignInEmail();
      await this.openNextScreen();
    } catch (error) {
      if (saved && errorCode(error) === 'auth/invalid-email') {
        // Someone else asked for a link in this browser. Their address stays
        // hidden from whoever opened this one, and is forgotten.
        this.storage.clearSignInEmail();
      } else if (saved) {
        this.emailForm.email().value.set(address);
      }
      const message = signInMessage(error, 'finish-link');
      this.message.set(message);
      this.step.set(message?.nextStep === 'send-new-link' ? 'failed' : 'confirm');
    }
  }

  private async sendNewLink(address: string): Promise<void> {
    this.message.set(null);
    try {
      await this.auth.sendSignInLink(address, this.next);
      this.storage.saveSignInEmail(address);
      const state: SignInScreenState = { sentTo: address };
      await this.router.navigate(['/sign-in'], {
        queryParams: { next: this.next },
        state,
        replaceUrl: true,
      });
    } catch (error) {
      this.message.set(signInMessage(error, 'send-link'));
    }
  }

  /** Replaces this address, so the used sign-in code leaves the history. */
  private openNextScreen(): Promise<boolean> {
    return this.router.navigateByUrl(resolveNextRoute(this.next), { replaceUrl: true });
  }
}

/** Rebuilds the full sign-in link, code included, from this screen's address. */
function signInLinkFrom(origin: string, params: Params): string {
  const url = new URL('/sign-in/finish', origin);
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, String(value));
  }
  return url.href;
}
