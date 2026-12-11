import type { IncomingMessage } from 'node:http';
import { Controller, HttpCode, HttpStatus, Param, Post, Req, type RawBodyRequest } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { ErrorResponseDto } from '#common/errors/error-response.dto.js';

import { PaymentEventsService } from './payment-events.service.js';

@ApiTags('payments')
@Controller('payments/webhooks')
export class PaymentWebhooksController {
  constructor(private readonly paymentEventsService: PaymentEventsService) {}

  @Post(':provider')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Event processed, already processed, or ignored' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'INVALID_WEBHOOK_SIGNATURE, VALIDATION_FAILED' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'NOT_FOUND: unknown provider' })
  receivePaymentProviderWebhook(
    @Param('provider') providerName: string,
    @Req() request: RawBodyRequest<IncomingMessage>,
  ): Promise<void> {
    return this.paymentEventsService.processPaymentProviderWebhook(providerName, {
      rawBody: request.rawBody,
      headers: request.headers,
    });
  }
}
