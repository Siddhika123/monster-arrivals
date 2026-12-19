import { DestroyRef, DOCUMENT, inject, Injectable } from '@angular/core';
import type { AbstractControl, FormGroupDirective, NgForm } from '@angular/forms';
import type { Field, FieldTree } from '@angular/forms/signals';
import { ErrorStateMatcher } from '@angular/material/core';

/**
 * When a field shows its error, for every form in the app.
 *
 * - Never while the guest is typing in the field.
 * - A format error appears once they leave a field they typed in.
 * - A "required" error appears only after a submit attempt, so tabbing past
 *   an empty field never scolds the guest.
 * - Once they start correcting a field, its error hides until they leave it.
 *
 * A submit attempt calls `revealAllErrors`, which marks every field as both
 * visited and edited.
 */
@Injectable()
export class AfterEditErrorStateMatcher extends ErrorStateMatcher {
  /** Inputs the guest has typed in since they last left them. */
  private readonly beingEdited = new WeakSet<EventTarget>();

  constructor() {
    super();
    const document = inject(DOCUMENT);
    const onInput = (event: Event) => event.target && this.beingEdited.add(event.target);
    const onLeave = (event: Event) => event.target && this.beingEdited.delete(event.target);
    document.addEventListener('input', onInput, true);
    document.addEventListener('focusout', onLeave, true);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('input', onInput, true);
      document.removeEventListener('focusout', onLeave, true);
    });
  }

  override isErrorState(
    control: AbstractControl | null,
    form: FormGroupDirective | NgForm | null,
  ): boolean {
    return !!control?.invalid && ((control.touched && control.dirty) || !!form?.submitted);
  }

  override isSignalErrorState(field: Field<unknown> | null): boolean {
    if (!field) {
      return false;
    }
    const state = field();
    if (state.formFieldBindings().some((binding) => this.beingEdited.has(binding.element))) {
      return false;
    }
    return state.invalid() && state.touched() && state.dirty();
  }
}

/** Shows every field's error, required ones included, after a submit attempt. */
export function revealAllErrors<T extends object>(tree: FieldTree<T>): void {
  const root = tree();
  root.markAsTouched();
  const fields = tree as unknown as Record<string, FieldTree<unknown> | undefined>;
  for (const key of Object.keys(root.value())) {
    fields[key]?.().markAsDirty();
  }
}
