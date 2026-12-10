import { Button } from '#ui/button/button.ts';

import type { DevCustomerView } from '../../login.types.ts';
import { useStyles } from './use-dev-customer-button.styles.ts';

interface DevCustomerButtonProps {
  customer: DevCustomerView;
  isDisabled: boolean;
  onSelect: (email: string) => void;
}

export function DevCustomerButton({ customer, isDisabled, onSelect }: DevCustomerButtonProps) {
  const styles = useStyles();

  return (
    <Button
      variant="outline"
      fullWidth
      isDisabled={isDisabled}
      onPress={() => onSelect(customer.email)}
      className={styles.root()}
    >
      <span className={styles.identity()}>
        <span className={styles.name()}>{customer.name}</span>
        <span className={styles.email()}>{customer.email}</span>
      </span>
      <span className={styles.region()}>{customer.region}</span>
    </Button>
  );
}
