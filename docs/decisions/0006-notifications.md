# ADR 0006: Independent messages module for notifications

## Status
Accepted.

## Context
- After a successful payment the customer receives a confirmation email (section 7.3). Email processing must not delay payment, and delivery failures must not affect the payment or the order status.
- Temporary delivery failures should be handled without losing notifications (section 7.3).
- Real email delivery is not required and may be simulated (section 7.3).
- In a typical application, sending messages is a shared service used by all modules, not tied to one business flow.

## Decision
- Messages are a separate module, independent of orders and of any other business module. It does not know what a message is about.
- Any module can ask it to send a message. The request carries:
  - the content, rendered by the calling module;
  - the recipient;
  - an idempotency key, so a repeated request does not create a second message. A deterministic key (for example built from the order id and the event) lets the caller look up the message status later without storing a message id.

  Example shape, not a contract: `sendMessage({ content, recipient, idempotencyKey })`.
- The messages module stores each request in its own queue and returns immediately.
- Orders sends a message on every order status change. In the monolith the request is made inside the same transaction as the status change.
- The messages module's own worker sends queued messages. Retries are the responsibility of this worker only; calling modules never retry:
  - temporary errors (for example timeout or provider 5xx): a limited number of attempts with increasing delay, then failed;
  - permanent errors (for example invalid address): failed at once.
- "Sent" means accepted by the email provider. Actual delivery to the mailbox (delivery and bounce webhooks) is out of scope.
- A failed message keeps a coarse failure reason next to the raw error: the provider refused the recipient, the provider stayed unavailable after all retries, or an error on our side.
- The order details show the messages about the order that failed, with the reason in customer terms, and let the customer send them again. Orders finds its messages by their deterministic idempotency keys; the messages module still knows nothing about orders.
- Sending again puts the same message back in the queue with a fresh retry budget and counts the resend. The message keeps its id, so the provider's idempotency check prevents a duplicate when an earlier attempt was in fact accepted but its response was lost. The history of attempts is kept only in the worker log.
- If a message is missing, the customer can request a statement of the order at any time (see `assumptions.md`).

### Mock email provider
- The email provider is simulated by a separate process with an HTTP API, like the mock payment provider (ADR 0004). The worker sends each message to it over HTTP, so a real provider can replace the mock without changing the queue or the retries.
- The mock writes the HTML of an accepted message to a local folder, ignored by git.
- Every request carries the id of our message as an idempotency key. A repeated send of the same message, for example after a lost response, does not create a duplicate.
- The worker classifies the answer: a timeout, a network error, 408, 429 or 5xx is temporary; any other 4xx is permanent.
- An admin page of the mock switches failure modes (temporary error, permanent rejection, lost response) to demonstrate retries and the failed state, and shows the accepted messages and the log of send requests.

## Alternatives considered
- Sending again as a copy of the failed message: keeps each attempt as a row, but the copy has a new id, so a message whose response was lost reaches the customer twice; the copies also need artificial idempotency keys.
- A table of send attempts next to the reset message: full history in the database; not needed for the assessment, the worker log is enough.
- Outbox of domain events in Orders, with a handler that turns events into emails. Two queues for one email; an event table is not needed while emails are the only side effect.
- The messages module stores nothing and only sends; callers retry through their own outbox. Every calling module would need its own outbox and retry logic.

## Consequences
- One queue serves all modules. No outbox in Orders.
- Risk, accepted: if the messages module is extracted into a separate service, the request is no longer in the caller's transaction. A crash between the status change and the request loses the message without any record. The statement of the order is the fallback. If this becomes unacceptable, the calling module needs an outbox.
- The queue grows with every status change. Cleanup of old messages is not implemented.
