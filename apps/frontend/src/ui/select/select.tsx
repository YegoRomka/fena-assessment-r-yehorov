import { Select as HeroSelect, Label, ListBox } from '@heroui/react';

import { SelectItem } from './select-item.tsx';
import { useSelect } from './use-select.ts';

export interface SelectOption<K extends string> {
  id: K;
  label: string;
}

interface SelectProps<K extends string> {
  label: string;
  isLabelHidden?: boolean;
  options: readonly SelectOption<K>[];
  value: K;
  onChange: (value: K) => void;
  className?: string;
}

export function Select<K extends string>({
  label,
  isLabelHidden,
  options,
  value,
  onChange,
  className,
}: SelectProps<K>) {
  const { handleChange } = useSelect(onChange);

  return (
    <HeroSelect
      aria-label={isLabelHidden ? label : undefined}
      value={value}
      onChange={handleChange}
      className={className}
    >
      {!isLabelHidden && <Label>{label}</Label>}
      <HeroSelect.Trigger>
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
