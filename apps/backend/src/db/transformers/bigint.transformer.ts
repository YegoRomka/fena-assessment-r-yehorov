import type { ValueTransformer } from 'typeorm';

export function parseBigint(value: string): number {
  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed)) {
    throw new RangeError(`BIGINT value ${value} is outside the safe integer range`);
  }

  return parsed;
}

export const bigintTransformer: ValueTransformer = {
  to: (value: number | null | undefined) => value,
  from: (value: string | null) => (value === null ? null : parseBigint(value)),
};
