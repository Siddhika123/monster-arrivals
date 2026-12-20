import { emailError, FieldTree, required, schema, validate } from '@angular/forms/signals';

export interface EmailModel {
  email: string;
}

// A deliberately loose check: something, an @, something, a dot, something.
// Firebase does the real check when it sends the link.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The email field on both sign-in screens. Spaces around the address are
 * ignored, since phone keyboards often add one after an autofilled email.
 */
export const emailSchema = schema<EmailModel>((path) => {
  required(path.email, { message: 'Enter your email address.' });
  validate(path.email, ({ value }) => {
    const raw = value();
    if (raw === '' || EMAIL_PATTERN.test(raw.trim())) {
      return undefined;
    }
    return emailError({ message: 'Enter an email address like name@example.com.' });
  });
});

/** The message for a field's first error, or an empty string. */
export function firstErrorMessage(field: FieldTree<string>): string {
  return field().errors()[0]?.message ?? '';
}
