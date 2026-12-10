import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';
import type { ReturnToState } from '#common/routing/routing.types.ts';

import { useStyles } from './use-sign-in-prompt.styles.ts';

interface SignInPromptProps {
  signInState: ReturnToState;
}

export function SignInPrompt({ signInState }: SignInPromptProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      <p className={styles.text()}>{t('product.signInPrompt')}</p>
      <Link to={PATHS.login} state={signInState} className={styles.link()}>
        {t('product.signIn')}
      </Link>
    </div>
  );
}
