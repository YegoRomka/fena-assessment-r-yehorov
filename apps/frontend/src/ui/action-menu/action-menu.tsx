import { Dropdown } from '@heroui/react';
import type { ReactNode } from 'react';

import { useStyles } from './use-action-menu.styles.ts';
import { useActionMenu } from './use-action-menu.ts';

export interface ActionMenuItem<K extends string> {
  id: K;
  label: string;
}

interface ActionMenuProps<K extends string> {
  label: string;
  icon: ReactNode;
  header?: ReactNode;
  items: readonly ActionMenuItem<K>[];
  onAction: (id: K) => void;
}

export function ActionMenu<K extends string>({ label, icon, header, items, onAction }: ActionMenuProps<K>) {
  const { handleAction } = useActionMenu(items, onAction);
  const styles = useStyles();

  return (
    <Dropdown>
      <Dropdown.Trigger aria-label={label} className={styles.trigger()}>
        {icon}
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end" className={styles.popover()}>
        {header}
        <Dropdown.Menu aria-label={label} onAction={handleAction}>
          {items.map((item) => (
            <Dropdown.Item key={item.id} id={item.id} textValue={item.label}>
              {item.label}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
