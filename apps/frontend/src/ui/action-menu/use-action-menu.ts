import type { Key } from '@heroui/react';

import type { ActionMenuItem } from './action-menu.tsx';

export function useActionMenu<K extends string>(items: readonly ActionMenuItem<K>[], onAction: (id: K) => void) {
  const handleAction = (key: Key) => {
    const item = items.find(({ id }) => id === key);

    if (item) {
      onAction(item.id);
    }
  };

  return { handleAction };
}
