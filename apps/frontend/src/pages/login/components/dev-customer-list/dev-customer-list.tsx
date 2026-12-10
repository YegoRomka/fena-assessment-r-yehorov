import { useTranslation } from 'react-i18next';

import type { DevCustomerListState } from '../../login.types.ts';
import { DevCustomerButton } from '../dev-customer-button/dev-customer-button.tsx';
import { useStyles } from './use-dev-customer-list.styles.ts';

export function DevCustomerList({ customers, isDisabled, onSelect }: DevCustomerListState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <section className={styles.root()}>
      <h2 className={styles.title()}>{t('login.devCustomers.title')}</h2>
      <p className={styles.description()}>{t('login.devCustomers.description')}</p>
      <ul className={styles.list()}>
        {customers.map((customer) => (
          <li key={customer.email}>
            <DevCustomerButton customer={customer} isDisabled={isDisabled} onSelect={onSelect} />
          </li>
        ))}
      </ul>
    </section>
  );
}
