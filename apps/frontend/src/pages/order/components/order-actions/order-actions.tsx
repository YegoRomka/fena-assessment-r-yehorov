import { useTranslation } from 'react-i18next';

import { Button } from '#ui/button/button.ts';
import { ConfirmDialog } from '#ui/confirm-dialog/confirm-dialog.tsx';

import type { OrderActionsState } from '../../order.types.ts';
import { useStyles } from './use-order-actions.styles.ts';

export function OrderActions({
  payOptions,
  canCancelPayment,
  isCancelingPayment,
  canCancelOrder,
  isCancelingOrder,
  canRefund,
  isRefunding,
  hasPendingRefund,
  isSendingStatement,
  isStatementSent,
  isBusy,
  errorCode,
  onCancelPayment,
  onCancelOrder,
  onRefund,
  onSendStatement,
}: OrderActionsState) {
  const { t } = useTranslation();
  const styles = useStyles();

  return (
    <div className={styles.root()}>
      {payOptions.map((option) => (
        <Button
          key={option.provider}
          size="lg"
          isPending={option.isPending}
          isDisabled={isBusy}
          onPress={option.onPay}
          className={styles.button()}
        >
          {option.providerKey
            ? t(`pay.${option.providerKey}`, { ns: 'payment-providers' })
            : t('order.actions.payWith', { provider: option.provider })}
        </Button>
      ))}
      {canCancelPayment && (
        <Button
          variant="outline"
          size="lg"
          isPending={isCancelingPayment}
          isDisabled={isBusy}
          onPress={onCancelPayment}
          className={styles.outlineButton()}
        >
          {t('order.actions.cancelPayment')}
        </Button>
      )}
      {canRefund && (
        <ConfirmDialog
          triggerLabel={t('order.actions.refund')}
          triggerVariant="outline"
          triggerSize="lg"
          title={t('order.actions.refundTitle')}
          description={t('order.actions.refundDescription')}
          confirmLabel={t('order.actions.refundConfirm')}
          cancelLabel={t('order.actions.keep')}
          isPending={isRefunding}
          isDisabled={isBusy}
          onConfirm={onRefund}
          className={styles.destructiveButton()}
        />
      )}
      {hasPendingRefund && <p className={styles.note()}>{t('order.actions.refundPending')}</p>}
      <div className={styles.secondary()}>
        <Button
          variant="outline"
          size="lg"
          isPending={isSendingStatement}
          isDisabled={isBusy}
          onPress={onSendStatement}
          className={styles.outlineButton()}
        >
          {t('order.actions.sendStatement')}
        </Button>
        {isStatementSent && (
          <p role="status" className={styles.note()}>
            {t('order.actions.statementSent')}
          </p>
        )}
        {canCancelOrder && (
          <ConfirmDialog
            triggerLabel={t('order.actions.cancelOrder')}
            triggerVariant="danger"
            triggerSize="lg"
            title={t('order.actions.cancelOrderTitle')}
            description={t('order.actions.cancelOrderDescription')}
            confirmLabel={t('order.actions.cancelOrderConfirm')}
            cancelLabel={t('order.actions.keep')}
            isPending={isCancelingOrder}
            isDisabled={isBusy}
            onConfirm={onCancelOrder}
            className={styles.button()}
          />
        )}
      </div>
      {errorCode && (
        <p role="alert" className={styles.error()}>
          {t(errorCode, { ns: 'errors' })}
        </p>
      )}
    </div>
  );
}
