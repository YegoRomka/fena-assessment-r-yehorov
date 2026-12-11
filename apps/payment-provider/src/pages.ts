import { behaviour, config, CREATE_FAILURES, REFUND_OUTCOMES } from './config.ts';
import { checkoutUrl, payments, refunds, type Payment } from './store.ts';
import { events } from './webhooks.ts';

const STYLE = `
  body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 1100px; padding: 0 1rem; color: #222; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 2rem; font-size: 0.9rem; }
  th, td { border-bottom: 1px solid #ddd; padding: 0.4rem; text-align: left; vertical-align: top; }
  code { font-size: 0.85rem; }
  .card { max-width: 420px; margin: 3rem auto; border: 1px solid #ddd; border-radius: 8px; padding: 1.5rem; }
  .actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
  button { padding: 0.5rem 1rem; cursor: pointer; }
  fieldset { margin-bottom: 2rem; }
  label { display: block; margin: 0.3rem 0; }
`;

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function formatAmount(amountMinor: number, currency: string): string {
  return `${Math.floor(amountMinor / 100)}.${String(amountMinor % 100).padStart(2, '0')} ${escapeHtml(currency)}`;
}

function formatTime(date: Date | null): string {
  return date ? date.toISOString().replace('T', ' ').slice(0, 19) : '';
}

function layout(title: string, content: string): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style>
</head>
<body>${content}</body>
</html>`;
}

export function checkoutPage(payment: Payment): string {
  const summary = `
    <p>Amount: <strong>${formatAmount(payment.amountMinor, payment.currency)}</strong></p>
    <p>Reference: <code>${escapeHtml(payment.merchantReference)}</code></p>`;

  if (payment.status !== 'pending') {
    return layout(
      'Mock checkout',
      `<div class="card"><h1>Mock checkout</h1>${summary}
        <p>This payment is <strong>${payment.status}</strong>.</p>
        <p><a href="${escapeHtml(payment.returnUrl)}">Return to the shop</a></p></div>`,
    );
  }

  return layout(
    'Mock checkout',
    `<div class="card"><h1>Mock checkout</h1>${summary}
      <form method="post" class="actions">
        <button name="action" value="succeed">Pay</button>
        <button name="action" value="fail">Decline</button>
        <button name="action" value="cancel">Cancel</button>
      </form></div>`,
  );
}

function option(value: string, selected: string): string {
  return `<option value="${value}"${value === selected ? ' selected' : ''}>${value}</option>`;
}

export function adminPage(): string {
  const paymentRows = [...payments.values()]
    .reverse()
    .map(
      (payment) => `<tr>
        <td><code>${payment.id}</code></td>
        <td><code>${escapeHtml(payment.merchantReference)}</code></td>
        <td>${formatAmount(payment.amountMinor, payment.currency)}</td>
        <td>${payment.status}${payment.failureReason ? ` (${payment.failureReason})` : ''}</td>
        <td>${formatTime(payment.createdAt)}</td>
        <td>${payment.status === 'pending' ? `<a href="${checkoutUrl(payment)}">checkout</a>` : ''}</td>
      </tr>`,
    )
    .join('');
  const refundRows = [...refunds.values()]
    .reverse()
    .map(
      (refund) => `<tr>
        <td><code>${refund.id}</code></td>
        <td><code>${refund.paymentId}</code></td>
        <td><code>${escapeHtml(refund.merchantReference)}</code></td>
        <td>${formatAmount(refund.amountMinor, refund.currency)}</td>
        <td>${refund.status}${refund.failureReason ? ` (${refund.failureReason})` : ''}</td>
        <td>${formatTime(refund.createdAt)}</td>
      </tr>`,
    )
    .join('');
  const eventRows = events
    .map(
      (event) => `<tr>
        <td><code>${event.id}</code></td>
        <td>${event.type}</td>
        <td><code>${String(event.data.id)}</code></td>
        <td>${event.delivery.status}</td>
        <td>${event.delivery.attempts}</td>
        <td>${escapeHtml(event.delivery.lastResult ?? '')}</td>
        <td>${formatTime(event.delivery.nextAttemptAt)}</td>
        <td><form method="post" action="/admin/events/${event.id}/resend"><button>Resend</button></form></td>
      </tr>`,
    )
    .join('');

  return layout(
    'Mock payment provider',
    `<h1>Mock payment provider ${escapeHtml(config.name)}</h1>
    <p>Webhook URL: <code>${escapeHtml(config.webhookUrl)}</code> · <a href="/admin">Refresh</a></p>
    <form method="post" action="/admin/config">
      <fieldset>
        <legend>Behaviour</legend>
        <label><input type="checkbox" name="dropWebhooks"${behaviour.dropWebhooks ? ' checked' : ''}>
          Drop webhooks (events are recorded, not sent)</label>
        <label>Create payment:
          <select name="createFailure">${CREATE_FAILURES.map((value) => option(value, behaviour.createFailure)).join('')}</select>
          (error: 500 without a payment; lost_response: payment created, connection closed)</label>
        <label><input type="checkbox" name="cancelFails"${behaviour.cancelFails ? ' checked' : ''}>
          Cancel fails (503, the payment stays pending)</label>
        <label><input type="checkbox" name="chargeDifferentAmount"${behaviour.chargeDifferentAmount ? ' checked' : ''}>
          Charge a different amount (a successful payment takes 1 minor unit more than requested)</label>
        <label>Refund outcome:
          <select name="refundOutcome">${REFUND_OUTCOMES.map((value) => option(value, behaviour.refundOutcome)).join('')}</select></label>
        <button>Save</button>
      </fieldset>
    </form>
    <h2>Payments</h2>
    <table><tr><th>ID</th><th>Reference</th><th>Amount</th><th>Status</th><th>Created</th><th></th></tr>${paymentRows}</table>
    <h2>Refunds</h2>
    <table><tr><th>ID</th><th>Payment</th><th>Reference</th><th>Amount</th><th>Status</th><th>Created</th></tr>${refundRows}</table>
    <h2>Webhook events</h2>
    <table><tr><th>ID</th><th>Type</th><th>Object</th><th>Delivery</th><th>Attempts</th><th>Last result</th><th>Next attempt</th><th></th></tr>${eventRows}</table>`,
  );
}
