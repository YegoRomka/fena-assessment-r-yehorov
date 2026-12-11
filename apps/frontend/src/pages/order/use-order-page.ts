import { canTransition, OrderStatus, PaymentStatus } from '@orders/shared';
import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';

import { toErrorCode } from '#common/api/to-error-code.ts';
import { useNow } from '#common/hooks/use-now.ts';
import { usePageRestore } from '#common/hooks/use-page-restore.ts';
import { FIRST_LOCATION_KEY } from '#common/routing/routing.constants.ts';
import { NO_COUPON } from '#modules/coupons/coupons.constants.ts';
import { toCouponCode } from '#modules/coupons/helpers/to-coupon-code.ts';
import { toCouponOptions } from '#modules/coupons/helpers/to-coupon-options.ts';
import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';
import { toOrderTotalsView } from '#modules/orders/helpers/to-order-totals-view.ts';
import { toPaymentProviderKey } from '#modules/payments/helpers/to-payment-provider-key.ts';

import { hasPendingRefund } from './helpers/has-pending-refund.ts';
import { isPaymentWindowOver } from './helpers/is-payment-window-over.ts';
import { toCouponLineView } from './helpers/to-coupon-line-view.ts';
import { toFailedMessagesView } from './helpers/to-failed-messages-view.ts';
import { toOrderHeaderView } from './helpers/to-order-header-view.ts';
import { toOrderItemLineViews } from './helpers/to-order-item-line-views.ts';
import { toOrderPageStatus } from './helpers/to-order-page-status.ts';
import { toPaymentLineViews } from './helpers/to-payment-line-views.ts';
import { toPaymentNoticeStatus } from './helpers/to-payment-notice-status.ts';
import { toSelectableCoupons } from './helpers/to-selectable-coupons.ts';
import { COUNTDOWN_TICK_MS, PAYMENT_ID_PARAM } from './order.constants.ts';
import type { EmailNoticeState, OrderActionsState, OrderErrorState, OrderSummaryState } from './order.types.ts';
import {
  useAvailableCouponListData,
  useCancelOrderData,
  useCancelPaymentData,
  useChangeCouponData,
  useCreatePaymentData,
  useCreateRefundData,
  useFailedOrderMessagesData,
  useOrderData,
  useRequestStatementData,
  useResendFailedMessagesData,
} from './use-order-page.data.ts';

export function useOrderPage() {
  const { t } = useTranslation();
  const { orderId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const email = useCustomerSessionStore((state) => state.email);
  const order = useOrderData(email, orderId);
  const createPayment = useCreatePaymentData(email, orderId);
  const cancelPayment = useCancelPaymentData(email, orderId);
  const cancelOrder = useCancelOrderData(email, orderId);
  const createRefund = useCreateRefundData(email, orderId);
  const requestStatement = useRequestStatementData(email, orderId);
  const changeCoupon = useChangeCouponData(email, orderId);
  const failedMessages = useFailedOrderMessagesData(email, orderId);
  const resendMessages = useResendFailedMessagesData(email, orderId);
  const now = useNow(COUNTDOWN_TICK_MS, Boolean(order.data?.expiresAt));

  const details = order.data;
  const pendingPayment = details?.payments.find((payment) => payment.status === PaymentStatus.Pending);
  const isRefundPending = details ? hasPendingRefund(details) : false;
  const isWindowOver = details ? isPaymentWindowOver(details, now) : false;
  const canChangeCoupon = details?.status === OrderStatus.New && pendingPayment === undefined && !isWindowOver;
  const coupons = useAvailableCouponListData(email, canChangeCoupon);

  const actionMutations = [createPayment, cancelPayment, cancelOrder, createRefund, requestStatement];
  const mutations = [...actionMutations, changeCoupon];
  const failedAction = actionMutations.find((mutation) => mutation.isError);
  const isBusy = mutations.some((mutation) => mutation.isPending) || createPayment.isSuccess;

  const resetActions = () => {
    mutations.forEach((mutation) => mutation.reset());
  };

  usePageRestore(() => {
    resetActions();
    resendMessages.reset();
    void failedMessages.refetch();
    void order.refetch();
  });

  const handlePay = (provider: string) => {
    resetActions();
    createPayment.mutate(provider, {
      onSuccess: ({ checkoutUrl }) => {
        if (checkoutUrl) {
          window.location.assign(checkoutUrl);
        }
      },
    });
  };

  const handleCancelPayment = () => {
    if (pendingPayment) {
      resetActions();
      cancelPayment.mutate(pendingPayment.id);
    }
  };

  const handleCancelOrder = () => {
    resetActions();
    cancelOrder.mutate();
  };

  const handleRefund = () => {
    resetActions();
    createRefund.mutate();
  };

  const handleSendStatement = () => {
    resetActions();
    requestStatement.mutate();
  };

  const handleResendMessages = () => {
    resendMessages.mutate();
  };

  const handleCouponChange = (value: string) => {
    const couponCode = toCouponCode(value);

    if (couponCode !== (details?.coupon?.code ?? null)) {
      resetActions();
      changeCoupon.mutate(couponCode);
    }
  };

  const handleBack = (event: MouseEvent<HTMLAnchorElement>) => {
    if (location.key !== FIRST_LOCATION_KEY && !searchParams.has(PAYMENT_ID_PARAM)) {
      event.preventDefault();
      void navigate(-1);
    }
  };

  const handleRetry = () => {
    void order.refetch();
  };

  const actions: OrderActionsState = {
    payOptions: (isWindowOver ? [] : (details?.paymentProviders ?? [])).map((provider) => ({
      provider,
      providerKey: toPaymentProviderKey(provider),
      isPending: createPayment.isPending && createPayment.variables === provider,
      onPay: () => handlePay(provider),
    })),
    canCancelPayment: details?.status === OrderStatus.New && pendingPayment !== undefined,
    isCancelingPayment: cancelPayment.isPending,
    canCancelOrder: details ? canTransition(details.status, OrderStatus.Canceled) && !isWindowOver : false,
    isCancelingOrder: cancelOrder.isPending,
    canRefund: details ? canTransition(details.status, OrderStatus.Refunded) && !isRefundPending : false,
    isRefunding: createRefund.isPending,
    hasPendingRefund: isRefundPending,
    isSendingStatement: requestStatement.isPending,
    isStatementSent: requestStatement.isSuccess,
    isBusy,
    errorCode: failedAction ? toErrorCode(failedAction.error) : null,
    onCancelPayment: handleCancelPayment,
    onCancelOrder: handleCancelOrder,
    onRefund: handleRefund,
    onSendStatement: handleSendStatement,
  };

  const selectableCoupons = details ? toSelectableCoupons(details.coupon, coupons.data ?? []) : [];
  const selectedCouponCode = changeCoupon.isPending ? changeCoupon.variables : (details?.coupon?.code ?? null);

  const summary: OrderSummaryState | null = details
    ? {
        coupon: toCouponLineView(details.coupon),
        couponSelect: canChangeCoupon
          ? {
              value: selectedCouponCode ?? NO_COUPON,
              options: toCouponOptions(selectableCoupons, t),
              hasCoupons: selectableCoupons.length > 0,
              isDisabled: isBusy,
              errorCode: changeCoupon.isError ? toErrorCode(changeCoupon.error) : null,
              onChange: handleCouponChange,
            }
          : null,
        totals: toOrderTotalsView(details),
        actions,
      }
    : null;

  const failedMessagesView = toFailedMessagesView(failedMessages.data ?? []);
  const emailNotice: EmailNoticeState | null = resendMessages.isSuccess
    ? { status: 'resent' }
    : failedMessagesView && {
        status: 'failed',
        failedMessages: failedMessagesView,
        isResending: resendMessages.isPending,
        errorCode: resendMessages.isError ? toErrorCode(resendMessages.error) : null,
        onResend: handleResendMessages,
      };

  const error: OrderErrorState = { errorCode: toErrorCode(order.error), onRetry: handleRetry };

  return {
    status: toOrderPageStatus(order.isPending, order.isError ? toErrorCode(order.error) : null),
    header: details ? toOrderHeaderView(details, now) : null,
    items: details ? toOrderItemLineViews(details) : [],
    payments: details ? toPaymentLineViews(details.payments) : [],
    paymentNotice: details && searchParams.has(PAYMENT_ID_PARAM) ? toPaymentNoticeStatus(details) : null,
    emailNotice: details ? emailNotice : null,
    summary,
    error,
    onBack: handleBack,
  };
}
