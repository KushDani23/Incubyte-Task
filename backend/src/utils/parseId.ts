import { ValidationError } from '../utils/errors';

export function parsePositiveInt(raw: string | string[] | undefined, label = 'ID'): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const num = Number(value);
  if (!value || !Number.isInteger(num) || num < 1) {
    throw new ValidationError(`Invalid ${label}`);
  }
  return num;
}
