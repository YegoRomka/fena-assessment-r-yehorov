import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { customersQueryKeys, getCurrentCustomer, getDevCustomerList } from '#modules/customers/customers.api.ts';
import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';

export function useSignInData() {
  const queryClient = useQueryClient();
  const signIn = useCustomerSessionStore((state) => state.signIn);

  return useMutation({
    mutationFn: getCurrentCustomer,
    onSuccess: (customer) => {
      queryClient.removeQueries();
      queryClient.setQueryData(customersQueryKeys.current(customer.email), customer);
      signIn(customer.email);
    },
  });
}

export function useDevCustomerListData() {
  return useQuery({
    queryKey: customersQueryKeys.devList(),
    queryFn: getDevCustomerList,
  });
}
