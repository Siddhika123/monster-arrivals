/**
 * Runs `test` as if the device were in another time zone, then switches back.
 * An async test switches back once its promise settles.
 *
 * Node applies a change to `TZ` straight away. Deleting `TZ` afterwards does
 * not bring back the system zone, so the original zone is restored by name.
 */
export function inTimeZone<T>(zone: string, test: () => T): T {
  const original = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const restore = () => {
    process.env['TZ'] = original;
  };
  process.env['TZ'] = zone;
  let result: T;
  try {
    result = test();
  } catch (error) {
    restore();
    throw error;
  }
  if (result instanceof Promise) {
    return result.finally(restore) as T;
  }
  restore();
  return result;
}
