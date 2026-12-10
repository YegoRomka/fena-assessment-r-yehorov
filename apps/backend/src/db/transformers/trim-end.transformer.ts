import type { ValueTransformer } from 'typeorm';

export function trimEnd(value: string): string {
  return value.trimEnd();
}

export const trimEndTransformer: ValueTransformer = {
  to: (value: string | null | undefined) => value,
  from: (value: string | null) => (value === null ? null : trimEnd(value)),
};
