import type { Key } from '@heroui/react';

export function useSelect<K extends string>(onChange: (value: K) => void) {
  const handleChange = (key: Key | null) => {
    if (key !== null) {
      onChange(String(key) as K);
    }
  };

  return { handleChange };
}
