import type { ErrorCode } from '@orders/shared';
import type { FormEvent } from 'react';

export interface LoginFormState {
  email: string;
  errorCode: ErrorCode | null;
  isSubmitting: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export interface DevCustomerView {
  email: string;
  name: string;
  region: string;
}

export interface DevCustomerListState {
  customers: DevCustomerView[];
  isDisabled: boolean;
  onSelect: (email: string) => void;
}
