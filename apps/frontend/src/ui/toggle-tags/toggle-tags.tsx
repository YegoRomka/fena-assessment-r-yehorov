import { Tag, TagGroup } from '@heroui/react';

import { useStyles } from './use-toggle-tags.styles.ts';
import { useToggleTags } from './use-toggle-tags.ts';

export interface ToggleTagOption<K extends string> {
  id: K;
  label: string;
}

interface ToggleTagsProps<K extends string> {
  label: string;
  options: readonly ToggleTagOption<K>[];
  selected: readonly K[];
  onChange: (selected: K[]) => void;
  className?: string;
}

export function ToggleTags<K extends string>({ label, options, selected, onChange, className }: ToggleTagsProps<K>) {
  const { handleSelectionChange } = useToggleTags(options, onChange);
  const styles = useStyles();

  return (
    <TagGroup
      aria-label={label}
      selectionMode="multiple"
      size="lg"
      selectedKeys={selected}
      onSelectionChange={handleSelectionChange}
      className={styles.root({ class: className })}
    >
      <TagGroup.List className={styles.list()}>
        {options.map((option) => (
          <Tag key={option.id} id={option.id}>
            {option.label}
          </Tag>
        ))}
      </TagGroup.List>
    </TagGroup>
  );
}
