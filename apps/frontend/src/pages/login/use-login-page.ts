import { useState, type FormEvent } from 'react';
import { useLocation } from 'react-router';

import { toErrorCode } from '#common/api/to-error-code.ts';
import { toReturnPath } from '#common/routing/helpers/to-return-path.ts';
import { useIsSignedIn } from '#modules/customers/customers.store.ts';

import { toDevCustomerView } from './helpers/to-dev-customer-view.ts';
import type { DevCustomerListState, LoginFormState } from './login.types.ts';
import { useDevCustomerListData, useSignInData } from './use-login-page.data.ts';

export function useLoginPage() {
  const isSignedIn = useIsSignedIn();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const signIn = useSignInData();
  const devCustomers = useDevCustomerListData();

  const handleEmailChange = (value: string) => {
    setEmail(value);
    signIn.reset();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    signIn.mutate(email.trim());
  };

  const handleDevCustomerSelect = (customerEmail: string) => {
    setEmail(customerEmail);
    signIn.mutate(customerEmail);
  };

  const form: LoginFormState = {
    email,
    errorCode: signIn.isError ? toErrorCode(signIn.error) : null,
    isSubmitting: signIn.isPending,
    onEmailChange: handleEmailChange,
    onSubmit: handleSubmit,
  };

  const devCustomerList: DevCustomerListState = {
    customers: (devCustomers.data ?? []).map(toDevCustomerView),
    isDisabled: signIn.isPending,
    onSelect: handleDevCustomerSelect,
  };

  return {
    isSignedIn,
    returnPath: toReturnPath(location.state),
    form,
    devCustomerList,
    hasDevCustomers: devCustomerList.customers.length > 0,
  };
}
