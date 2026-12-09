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
- If a message failed or is missing, the customer can request a statement of the order at any time (see `assumptions.md`). Showing the delivery status of messages in the order details is possible but not planned now.

### Mock email provider
- Sending is simulated by writing the HTML of the message to a local folder, ignored by git.
- A repeated send of the same message does not create a duplicate file.
- A configurable failure mode demonstrates retries and the failed state.

## Alternatives considered
- Outbox of domain events in Orders, with a handler that turns events into emails. Two queues for one email; an event table is not needed while emails are the only side effect.
- The messages module stores nothing and only sends; callers retry through their own outbox. Every calling module would need its own outbox and retry logic.

## Consequences
- One queue serves all modules. No outbox in Orders.
- Risk, accepted: if the messages module is extracted into a separate service, the request is no longer in the caller's transaction. A crash between the status change and the request loses the message without any record. The statement of the order is the fallback. If this becomes unacceptable, the calling module needs an outbox.
- The queue grows with every status change. Cleanup of old messages is not implemented.
