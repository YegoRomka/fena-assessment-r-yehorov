import { ListBox } from '@heroui/react';

interface SelectItemProps {
  id: string;
  label: string;
}

export function SelectItem({ id, label }: SelectItemProps) {
  return (
    <ListBox.Item id={id} textValue={label}>
      {label}
      <ListBox.ItemIndicator />
    </ListBox.Item>
  );
}
