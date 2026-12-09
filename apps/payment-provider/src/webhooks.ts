import { createHmac } from 'node:crypto';

import { behaviour, config } from './config.ts';
import { newId } from './store.ts';

export type EventType =
  'payment.succeeded' | 'payment.failed' | 'payment.canceled' | 'refund.succeeded' | 'refund.failed';

export type DeliveryStatus = 'pending' | 'delivered' | 'failed' | 'dropped';

export interface WebhookEvent {
  id: string;
  type: EventType;
  createdAt: Date;
  data: Record<string, unknown>;
  delivery: {
    status: DeliveryStatus;
    attempts: number;
    lastResult: string | null;
    nextAttemptAt: Date | null;
  };
}

const RETRY_DELAYS_MS = [10_000, 30_000, 60_000, 300_000, 900_000];
const DELIVERY_TIMEOUT_MS = 10_000;

export const events: WebhookEvent[] = [];

const timers = new Map<string, NodeJS.Timeout>();

export function emit(type: EventType, data: Record<string, unknown>): void {
  const event: WebhookEvent = {
    id: newId('evt'),
    type,
    createdAt: new Date(),
    data,
    delivery: { status: 'pending', attempts: 0, lastResult: null, nextAttemptAt: null },
  };

  events.unshift(event);
  if (behaviour.dropWebhooks) {
    event.delivery.status = 'dropped';

    return;
  }

  void deliver(event);
}

export function resend(eventId: string): boolean {
  const event = events.find((candidate) => candidate.id === eventId);
  if (!event) {
    return false;
  }

  clearTimeout(timers.get(eventId));
  timers.delete(eventId);
  event.delivery = { status: 'pending', attempts: 0, lastResult: null, nextAttemptAt: null };
  void deliver(event);

  return true;
}

export function sign(body: string, timestamp: number): string {
  const signature = createHmac('sha256', config.webhookSecret).update(`${timestamp}.${body}`).digest('hex');

  return `t=${timestamp},v1=${signature}`;
}

async function deliver(event: WebhookEvent): Promise<void> {
  const body = JSON.stringify({
    id: event.id,
    type: event.type,
    created: Math.floor(event.createdAt.getTime() / 1000),
    data: event.data,
  });
  const delivery = event.delivery;

  delivery.attempts += 1;
  delivery.nextAttemptAt = null;
  try {
    const response = await fetch(config.webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-mock-signature': sign(body, Math.floor(Date.now() / 1000)) },
      body,
      signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
    });

    delivery.lastResult = `HTTP ${response.status}`;
    if (response.ok) {
      delivery.status = 'delivered';

      return;
    }
  } catch (error) {
    delivery.lastResult = error instanceof Error ? error.message : String(error);
  }

  const delay = RETRY_DELAYS_MS[delivery.attempts - 1];
  if (delay === undefined) {
    delivery.status = 'failed';

    return;
  }

  delivery.nextAttemptAt = new Date(Date.now() + delay);
  timers.set(
    event.id,
    setTimeout(() => void deliver(event), delay),
  );
}
