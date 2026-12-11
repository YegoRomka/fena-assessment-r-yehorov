import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import { MESSAGE_FAILURE_REASON } from '#common/constants/message-failure-reasons.js';
import { Message } from '#common/entities/message.entity.js';
import { MessageStatus } from '#common/enums/message-status.js';
import {
  MESSAGES_MAX_ATTEMPTS,
  MESSAGES_RETRY_BASE_DELAY_SECONDS,
} from '#modules/messages/jobs/message-sending.constants.js';
import { MessagesService } from '#modules/messages/messages.service.js';
import {
  getOrderCreatedMessageKey,
  getOrderPaidMessageKey,
} from '#modules/orders/messages/helpers/order-message-keys.js';

import { createOrder } from '../support/api/orders-api.js';
import { startTestApp } from '../support/app/test-app.js';
import type { TestApp } from '../support/app/test-app.types.js';
import { findSecondsUntilMessageAttempt, makeMessageDue } from '../support/database/database-time.js';
import { FakeSendFailure } from '../support/fakes/fake-mail-provider.constants.js';
import type { FakeMailProvider } from '../support/fakes/fake-mail-provider.js';
import {
  CUSTOMER_EMAIL,
  DUPLICATE_MESSAGE_BODY,
  DUPLICATE_MESSAGE_SUBJECT,
  FAILED_ATTEMPTS_BEFORE_SUCCESS,
  ORDER_ITEMS,
  RETRY_DELAY_TOLERANCE_SECONDS,
  SECOND_RETRY_DELAY_SECONDS,
} from './05-message-delivery-retries.constants.js';

describe('05 message delivery retries', () => {
  let testApp: TestApp;
  let mailProvider: FakeMailProvider;

  before(async () => {
    testApp = await startTestApp();
    mailProvider = testApp.mailProvider;
  });

  after(async () => {
    await testApp?.close();
  });

  beforeEach(() => {
    mailProvider.reset();
  });

  async function createOrderMessage(): Promise<{ orderId: string; messageId: string }> {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
    const message = await testApp.dataSource
      .getRepository(Message)
      .findOneByOrFail({ idempotencyKey: getOrderCreatedMessageKey(order.id) });

    return { orderId: order.id, messageId: message.id };
  }

  function findMessage(messageId: string): Promise<Message> {
    return testApp.dataSource.getRepository(Message).findOneByOrFail({ id: messageId });
  }

  async function sendDueMessage(messageId: string): Promise<void> {
    await makeMessageDue(testApp.dataSource, messageId);
    await testApp.messageSendingJob.dispatchPendingMessages();
  }

  async function assertNextAttemptIn(messageId: string, delaySeconds: number): Promise<void> {
    const secondsUntilNextAttempt = await findSecondsUntilMessageAttempt(testApp.dataSource, messageId);

    assert.ok(secondsUntilNextAttempt > delaySeconds - RETRY_DELAY_TOLERANCE_SECONDS);
    assert.ok(secondsUntilNextAttempt <= delaySeconds);
  }

  it('1. a temporary failure is retried after the base delay', async () => {
    const { messageId } = await createOrderMessage();

    mailProvider.sendFailure = FakeSendFailure.Temporary;
    await testApp.messageSendingJob.dispatchPendingMessages();

    const message = await findMessage(messageId);

    assert.equal(message.status, MessageStatus.Pending);
    assert.equal(message.attempts, 1);
    assert.equal(message.failureReason, MESSAGE_FAILURE_REASON.ProviderUnavailable);
    assert.ok(message.lastError);
    await assertNextAttemptIn(messageId, MESSAGES_RETRY_BASE_DELAY_SECONDS);
  });

  it('2. a message is not sent again before its next attempt', async () => {
    const { messageId } = await createOrderMessage();

    mailProvider.sendFailure = FakeSendFailure.Temporary;
    await testApp.messageSendingJob.dispatchPendingMessages();
    mailProvider.sendFailure = FakeSendFailure.None;
    await testApp.messageSendingJob.dispatchPendingMessages();

    const message = await findMessage(messageId);

    assert.equal(message.status, MessageStatus.Pending);
    assert.equal(message.attempts, 1);
    assert.equal(mailProvider.findMailsByKey(messageId).length, 0);
  });

  it('3. the delay doubles and a later success clears the error', async () => {
    const { messageId } = await createOrderMessage();

    mailProvider.sendFailure = FakeSendFailure.Temporary;

    for (let attempt = 1; attempt <= FAILED_ATTEMPTS_BEFORE_SUCCESS; attempt += 1) {
      await sendDueMessage(messageId);
    }

    assert.equal((await findMessage(messageId)).attempts, FAILED_ATTEMPTS_BEFORE_SUCCESS);
    await assertNextAttemptIn(messageId, SECOND_RETRY_DELAY_SECONDS);

    mailProvider.sendFailure = FakeSendFailure.None;
    await sendDueMessage(messageId);

    const message = await findMessage(messageId);

    assert.equal(message.status, MessageStatus.Sent);
    assert.equal(message.attempts, FAILED_ATTEMPTS_BEFORE_SUCCESS + 1);
    assert.equal(message.lastError, null);
    assert.equal(message.failureReason, null);
    assert.ok(message.sentAt);
    assert.equal(mailProvider.findMailsByKey(messageId).length, 1);
  });

  it('4. a message fails after the maximum number of temporary failures', async () => {
    const { messageId } = await createOrderMessage();

    mailProvider.sendFailure = FakeSendFailure.Temporary;

    for (let attempt = 1; attempt <= MESSAGES_MAX_ATTEMPTS; attempt += 1) {
      await sendDueMessage(messageId);
    }

    await sendDueMessage(messageId);

    const message = await findMessage(messageId);

    assert.equal(message.status, MessageStatus.Failed);
    assert.equal(message.attempts, MESSAGES_MAX_ATTEMPTS);
    assert.equal(message.failureReason, MESSAGE_FAILURE_REASON.ProviderUnavailable);
  });

  it('5. the same message requested twice is stored once', async () => {
    const { orderId } = await createOrderMessage();
    const idempotencyKey = getOrderPaidMessageKey(orderId);
    const messageRequest = {
      idempotencyKey,
      recipient: CUSTOMER_EMAIL,
      subject: DUPLICATE_MESSAGE_SUBJECT,
      body: DUPLICATE_MESSAGE_BODY,
    };

    await MessagesService.requestMessage(testApp.dataSource.manager, messageRequest);
    await MessagesService.requestMessage(testApp.dataSource.manager, messageRequest);

    assert.equal(await testApp.dataSource.getRepository(Message).countBy({ idempotencyKey }), 1);
  });
});
