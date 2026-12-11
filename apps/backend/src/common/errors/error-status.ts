import { HttpStatus } from '@nestjs/common';
import { ErrorCode } from '@orders/shared';

export const HTTP_STATUS_BY_ERROR_CODE: Record<ErrorCode, HttpStatus> = {
  [ErrorCode.ValidationFailed]: HttpStatus.BAD_REQUEST,
  [ErrorCode.CustomerEmailRequired]: HttpStatus.BAD_REQUEST,
  [ErrorCode.CustomerNotFound]: HttpStatus.NOT_FOUND,
  [ErrorCode.ProductNotFound]: HttpStatus.NOT_FOUND,
  [ErrorCode.ProductPriceUnavailable]: HttpStatus.UNPROCESSABLE_ENTITY,
  [ErrorCode.InsufficientStock]: HttpStatus.CONFLICT,
  [ErrorCode.CouponNotFound]: HttpStatus.NOT_FOUND,
  [ErrorCode.CouponAlreadyUsed]: HttpStatus.CONFLICT,
  [ErrorCode.OrderNotFound]: HttpStatus.NOT_FOUND,
  [ErrorCode.OrderNotEditable]: HttpStatus.CONFLICT,
  [ErrorCode.InvalidStatusTransition]: HttpStatus.CONFLICT,
  [ErrorCode.OrderNotPayable]: HttpStatus.CONFLICT,
  [ErrorCode.OrderNotRefundable]: HttpStatus.CONFLICT,
  [ErrorCode.PaymentNotFound]: HttpStatus.NOT_FOUND,
  [ErrorCode.PaymentNotCancelable]: HttpStatus.CONFLICT,
  [ErrorCode.RefundInProgress]: HttpStatus.CONFLICT,
  [ErrorCode.PaymentProviderUnavailable]: HttpStatus.SERVICE_UNAVAILABLE,
  [ErrorCode.InvalidWebhookSignature]: HttpStatus.BAD_REQUEST,
  [ErrorCode.ServiceNotReady]: HttpStatus.SERVICE_UNAVAILABLE,
  [ErrorCode.NotFound]: HttpStatus.NOT_FOUND,
  [ErrorCode.InternalError]: HttpStatus.INTERNAL_SERVER_ERROR,
};
