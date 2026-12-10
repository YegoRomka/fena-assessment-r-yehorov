import { NumberField as HeroNumberField, Label } from '@heroui/react';

import { useStyles } from './use-number-field.styles.ts';
import { useNumberField } from './use-number-field.ts';

interface NumberFieldProps {
  label: string;
  value: number;
  minValue: number;
  maxValue: number;
  onChange: (value: number) => void;
  isDisabled?: boolean;
  className?: string;
}

export function NumberField({ label, value, minValue, maxValue, onChange, isDisabled, className }: NumberFieldProps) {
  const { maxLength } = useNumberField(maxValue);
  const styles = useStyles();

  return (
    <HeroNumberField
      value={value}
      minValue={minValue}
      maxValue={maxValue}
      onChange={onChange}
      isDisabled={isDisabled}
      className={className}
    >
      <Label>{label}</Label>
      <HeroNumberField.Group className={styles.group()}>
        <HeroNumberField.DecrementButton />
        <HeroNumberField.Input maxLength={maxLength} className={styles.input()} />
        <HeroNumberField.IncrementButton />
      </HeroNumberField.Group>
    </HeroNumberField>
  );
}
