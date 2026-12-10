import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';

import { DevCustomerList } from './components/dev-customer-list/dev-customer-list.tsx';
import { LoginForm } from './components/login-form/login-form.tsx';
import { useStyles } from './use-login-page.styles.ts';
import { useLoginPage } from './use-login-page.ts';

export function LoginPage() {
  const { t } = useTranslation();
  const page = useLoginPage();
  const styles = useStyles();

  if (page.isSignedIn) {
    return <Navigate to={PATHS.shop} replace />;
  }

  return (
    <div className={styles.root()}>
      <section className={styles.card()}>
        <h1 className={styles.title()}>{t('login.title')}</h1>
        <p className={styles.description()}>{t('login.description')}</p>
        <LoginForm {...page.form} />
      </section>
      {page.hasDevCustomers && <DevCustomerList {...page.devCustomerList} />}
    </div>
  );
}
