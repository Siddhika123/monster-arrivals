import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Location, NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatInput, MatLabel } from '@angular/material/input';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { revealAllErrors } from '../core/error-timing';
import { GuestStorage } from '../core/guest-storage.service';
import { isNextKey, NextKey, resolveNextRoute } from '../core/next-route';
import { SignInMessage, signInMessage } from './auth-messages';
import { EmailModel, emailSchema, firstErrorMessage } from './email-field';
import { AppIcon } from '../shell/icon';
import { SignInNotice } from './sign-in-notice';

/** The free plan sends 5 sign-in emails a day, so resending waits a minute. */
const RESEND_WAIT_MS = 60_000;

/** Navigation state this screen understands. */
export interface SignInScreenState {
  /** Opens the screen on "Check your email" for this address. */
  sentTo?: string;
  /** The session ended as the guest sent the form, so nothing was sent. */
  sessionEnded?: boolean;
}

@Component({
  selector: 'app-sign-in-page',
  imports: [
    AppIcon,
    FormRoot,
    FormField,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    NgOptimizedImage,
    SignInNotice,
  ],
  templateUrl: './sign-in.page.html',
  styleUrl: './sign-in.page.scss',
})
export class SignInPage {
  private readonly auth = inject(AuthService);
  private readonly storage = inject(GuestStorage);
  private readonly router = inject(Router);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly injector = inject(Injector);
  private readonly next: NextKey;

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');

  /** The address the link went to. Set means "Check your email" is showing. */
  protected readonly sentTo = signal<string | null>(null);
  protected readonly googleBusy = signal(false);
  protected readonly resendBusy = signal(false);
  protected readonly googleMessage = signal<SignInMessage | null>(null);
  protected readonly emailMessage = signal<SignInMessage | null>(null);
  protected readonly sessionEnded: boolean;

  protected readonly emailForm = form(signal<EmailModel>({ email: '' }), emailSchema, {
    submission: {
      action: async (fields) => {
        await this.sendFirstLink(fields().value().email.trim());
        return undefined;
      },
      onInvalid: (fields) => {
        revealAllErrors(fields);
        this.emailInput()?.nativeElement.focus();
      },
    },
  });
  protected readonly emailError = computed(() => firstErrorMessage(this.emailForm.email));

  /** One action at a time, so a double tap can't send two emails. */
  protected readonly busy = computed(
    () => this.googleBusy() || this.resendBusy() || this.emailForm().submitting(),
  );

  private readonly now = signal(Date.now());
  private readonly resendAllowedAt = signal(0);
  protected readonly resendWaitSeconds = computed(() =>
    Math.max(0, Math.ceil((this.resendAllowedAt() - this.now()) / 1000)),
  );
  private resendTimer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    const key = inject(ActivatedRoute).snapshot.queryParamMap.get('next');
    this.next = isNextKey(key) ? key : 'flight';

    // The finish screen sends here after mailing a fresh link, and the flight
    // form when the session ended as the guest sent it.
    const state = (this.router.currentNavigation()?.extras.state ??
      inject(Location).getState()) as SignInScreenState | null;
    this.sessionEnded = state?.sessionEnded === true;
    if (state?.sentTo) {
      this.showSent(state.sentTo, false);
    }

    inject(DestroyRef).onDestroy(() => clearInterval(this.resendTimer));
  }

  /** Runs straight from the tap, so the browser lets the popup open. */
  protected async continueWithGoogle(): Promise<void> {
    if (this.busy()) {
      return;
    }
    this.clearMessages();
    this.googleBusy.set(true);
    try {
      await this.auth.signInWithGoogle();
      await this.router.navigateByUrl(resolveNextRoute(this.next));
    } catch (error) {
      const message = signInMessage(error, 'google');
      this.googleMessage.set(message);
      if (message?.tone === 'hint') {
        this.announcer.announce(message.text);
      }
    } finally {
      this.googleBusy.set(false);
    }
  }

  protected async resend(): Promise<void> {
    const address = this.sentTo();
    if (!address || this.busy() || this.resendWaitSeconds() > 0) {
      return;
    }
    this.clearMessages();
    this.resendBusy.set(true);
    try {
      await this.auth.sendSignInLink(address, this.next);
      this.storage.saveSignInEmail(address);
      this.startResendWait();
      this.announcer.announce(`We sent a new link to ${address}.`);
    } catch (error) {
      this.emailMessage.set(signInMessage(error, 'send-link'));
    } finally {
      this.resendBusy.set(false);
    }
  }

  protected useDifferentEmail(): void {
    this.clearMessages();
    this.sentTo.set(null);
    afterNextRender(() => this.emailInput()?.nativeElement.select(), { injector: this.injector });
  }

  private async sendFirstLink(address: string): Promise<void> {
    if (this.googleBusy()) {
      return;
    }
    this.clearMessages();
    try {
      await this.auth.sendSignInLink(address, this.next);
      this.storage.saveSignInEmail(address);
      this.showSent(address, true);
    } catch (error) {
      this.emailMessage.set(signInMessage(error, 'send-link'));
    }
  }

  private showSent(address: string, moveFocus: boolean): void {
    this.emailForm.email().value.set(address);
    this.sentTo.set(address);
    this.startResendWait();
    if (moveFocus) {
      afterNextRender(() => this.heading().nativeElement.focus(), { injector: this.injector });
    }
  }

  private startResendWait(): void {
    this.resendAllowedAt.set(Date.now() + RESEND_WAIT_MS);
    this.now.set(Date.now());
    clearInterval(this.resendTimer);
    this.resendTimer = setInterval(() => {
      this.now.set(Date.now());
      if (this.resendWaitSeconds() === 0) {
        clearInterval(this.resendTimer);
        this.announcer.announce('You can send the link again now.');
      }
    }, 1000);
  }

  private clearMessages(): void {
    this.googleMessage.set(null);
    this.emailMessage.set(null);
  }
}
