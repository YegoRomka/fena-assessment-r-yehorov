import type { Selection } from '@heroui/react';

export function useToggleTags<K extends string>(options: readonly { id: K }[], onChange: (selected: K[]) => void) {
  const handleSelectionChange = (keys: Selection) => {
    onChange(keys === 'all' ? options.map(({ id }) => id) : [...keys].map((key) => String(key) as K));
  };

  return { handleSelectionChange };
}
