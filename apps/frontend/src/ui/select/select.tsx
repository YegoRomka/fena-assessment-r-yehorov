import { Select as HeroSelect, Label, ListBox } from '@heroui/react';
import type { ReactNode } from 'react';

import { SelectItem } from './select-item.tsx';
import { useStyles } from './use-select.styles.ts';
import { useSelect } from './use-select.ts';

export interface SelectOption<K extends string> {
  id: K;
  label: string;
}

interface SelectProps<K extends string> {
  label: string;
  isLabelHidden?: boolean;
  icon?: ReactNode;
  options: readonly SelectOption<K>[];
  value: K;
  isDisabled?: boolean;
  onChange: (value: K) => void;
  className?: string;
}

export function Select<K extends string>({
  label,
  isLabelHidden,
  icon,
  options,
  value,
  isDisabled,
  onChange,
  className,
}: SelectProps<K>) {
  const { handleChange } = useSelect(onChange);
  const styles = useStyles();

  return (
    <HeroSelect
      aria-label={isLabelHidden ? label : undefined}
      value={value}
      isDisabled={isDisabled}
      onChange={handleChange}
      className={className}
    >
      {!isLabelHidden && <Label>{label}</Label>}
      <HeroSelect.Trigger className={styles.trigger()}>
        {icon}
        <HeroSelect.Value />
        <HeroSelect.Indicator />
      </HeroSelect.Trigger>
      <HeroSelect.Popover>
        <ListBox>
          {options.map((option) => (
            <SelectItem key={option.id} id={option.id} label={option.label} />
          ))}
        </ListBox>
      </HeroSelect.Popover>
    </HeroSelect>
  );
}
