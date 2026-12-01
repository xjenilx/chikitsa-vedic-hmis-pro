// Lightweight, dependency-free form validation helpers.

export type Validator = (value: string) => string | undefined;

export const required =
  (label = 'This field'): Validator =>
  (value) =>
    !value || !value.trim() ? `${label} is required` : undefined;

export const minLength =
  (n: number, label = 'This field'): Validator =>
  (value) =>
    value && value.trim().length < n ? `${label} must be at least ${n} characters` : undefined;

export const isEmail: Validator = (value) =>
  value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? 'Enter a valid email address' : undefined;

export const isPhone: Validator = (value) =>
  value && !/^[+]?[\d\s-]{7,15}$/.test(value) ? 'Enter a valid phone number' : undefined;

export const isPositiveNumber =
  (label = 'Value'): Validator =>
  (value) => {
    const n = Number(value);
    return value && (Number.isNaN(n) || n < 0) ? `${label} must be a positive number` : undefined;
  };

// Run a set of validators against a field map. Returns a { field: message } errors object
// (only includes fields that failed) and an `isValid` flag.
export function validate<Fields extends string>(
  values: Record<Fields, string>,
  schema: Partial<Record<Fields, Validator[]>>,
): { errors: Partial<Record<Fields, string>>; isValid: boolean } {
  const errors: Partial<Record<Fields, string>> = {};
  (Object.keys(schema) as Fields[]).forEach((field) => {
    const validators = schema[field];
    if (!validators) return;
    for (const v of validators) {
      const msg = v(values[field] ?? '');
      if (msg) {
        errors[field] = msg;
        break;
      }
    }
  });
  return { errors, isValid: Object.keys(errors).length === 0 };
}
