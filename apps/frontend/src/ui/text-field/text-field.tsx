import { FieldError, TextField as HeroTextField, Input, Label } from '@heroui/react';

import { useTextField } from './use-text-field.ts';

interface TextFieldProps {
  label: string;
  name: string;
  type?: 'text' | 'email';
  autoComplete?: string;
  value: string;
  onChange: (value: string) => void;
  isRequired?: boolean;
  errorMessage?: string | null;
  className?: string;
}

export function TextField({
  label,
  name,
  type = 'text',
  autoComplete,
  value,
  onChange,
  isRequired,
  errorMessage,
  className,
}: TextFieldProps) {
  const { isInvalid, error } = useTextField(errorMessage);

  return (
    <HeroTextField
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      isRequired={isRequired}
      isInvalid={isInvalid}
      fullWidth
      className={className}
    >
      <Label>{label}</Label>
      <Input autoComplete={autoComplete} />
      <FieldError>{error}</FieldError>
    </HeroTextField>
  );
}
