import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { email, form, required } from '@angular/forms/signals';
import { AfterEditErrorStateMatcher, revealAllErrors } from './error-timing';

describe('AfterEditErrorStateMatcher', () => {
  let matcher: AfterEditErrorStateMatcher;

  beforeEach(() => {
    matcher = TestBed.runInInjectionContext(() => new AfterEditErrorStateMatcher());
  });

  function emailForm() {
    return TestBed.runInInjectionContext(() =>
      form(signal({ email: '', name: '' }), (path) => {
        required(path.email);
        email(path.email);
        required(path.name);
      }),
    );
  }

  it('shows no error on a field the guest has not reached', () => {
    expect(matcher.isSignalErrorState(emailForm().email)).toBe(false);
  });

  it('shows no "required" error when the guest only tabs past an empty field', () => {
    const fields = emailForm();
    fields.email().markAsTouched();

    expect(matcher.isSignalErrorState(fields.email)).toBe(false);
  });

  it('shows no error while the guest is still typing in the field', () => {
    const fields = emailForm();
    fields.email().value.set('guest@');
    fields.email().markAsDirty();

    expect(matcher.isSignalErrorState(fields.email)).toBe(false);
  });

  it('shows the format error once the guest leaves a field they typed in', () => {
    const fields = emailForm();
    fields.email().value.set('guest@');
    fields.email().markAsDirty();
    fields.email().markAsTouched();

    expect(matcher.isSignalErrorState(fields.email)).toBe(true);
  });

  it('shows every error, required ones too, after a submit attempt', () => {
    const fields = emailForm();

    revealAllErrors(fields);

    expect(matcher.isSignalErrorState(fields.email)).toBe(true);
    expect(matcher.isSignalErrorState(fields.name)).toBe(true);
  });

  it('shows nothing for a valid field', () => {
    const fields = emailForm();
    fields.email().value.set('guest@example.com');
    revealAllErrors(fields);

    expect(matcher.isSignalErrorState(fields.email)).toBe(false);
  });
});
