import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';

import type { EmailNoticeState } from '../../order.types.ts';
import { useStyles } from './use-email-notice.styles.ts';

interface EmailNoticeProps {
  notice: EmailNoticeState;
}

export function EmailNotice({ notice }: EmailNoticeProps) {
  const { t } = useTranslation();
  const styles = useStyles({ status: notice.status });

  if (notice.status === 'resent') {
    return (
      <div role="status" className={styles.root()}>
        <p className={styles.title()}>{t('order.emailNotice.resent.title')}</p>
        <p className={styles.description()}>{t('order.emailNotice.resent.description')}</p>
      </div>
    );
  }

  const { failedMessages } = notice;

  return (
    <div role="status" className={styles.root()}>
      <p className={styles.title()}>{t('order.emailNotice.title', { count: failedMessages.messages.length })}</p>
      <ul className={styles.list()}>
        {failedMessages.messages.map((message) => (
          <li key={`${message.subject}-${message.createdAt}`}>
            {message.subject} <span className={styles.date()}>· {message.createdAt}</span>
          </li>
        ))}
      </ul>
      <p className={styles.description()}>
        {t(`order.emailNotice.reason.${failedMessages.reason}`, { recipient: failedMessages.recipient })}
      </p>
      {notice.errorCode && <p className={styles.error()}>{t(notice.errorCode, { ns: 'errors' })}</p>}
      <Button isPending={notice.isResending} onPress={notice.onResend} className={styles.action()}>
        {t('order.emailNotice.resend')}
      </Button>
    </div>
  );
}
