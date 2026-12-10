import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';
import { TextField } from '#ui/text-field/text-field.tsx';

import type { LoginFormState } from '../../login.types.ts';
import { useStyles } from './use-login-form.styles.ts';

export function LoginForm({ email, errorCode, isSubmitting, onEmailChange, onSubmit }: LoginFormState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <form onSubmit={onSubmit} className={styles.root()}>
      <TextField
        label={t('login.email')}
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={onEmailChange}
        isRequired
        errorMessage={errorCode && t(errorCode, { ns: 'errors' })}
      />
      <Button type="submit" isPending={isSubmitting} fullWidth>
        {t('login.submit')}
      </Button>
    </form>
  );
}
