import { behaviour, config, SEND_FAILURES } from './config.ts';
import { mails, requestLog, type Mail } from './store.ts';

const STYLE = `
  body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 1100px; padding: 0 1rem; color: #222; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 2rem; font-size: 0.9rem; }
  th, td { border-bottom: 1px solid #ddd; padding: 0.4rem; text-align: left; vertical-align: top; }
  code { font-size: 0.85rem; }
  button { padding: 0.5rem 1rem; cursor: pointer; }
  fieldset { margin-bottom: 2rem; }
  label { display: block; margin: 0.3rem 0; }
`;

const SEND_FAILURE_DESCRIPTIONS: Record<string, string> = {
  none: 'accept every message',
  temporary: '503, nothing is accepted; the sender should retry',
  permanent: '422 invalid recipient, nothing is accepted; the sender should not retry',
  lost_response: 'the message is accepted, then the connection is closed without an answer',
};

export function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function formatTime(date: Date): string {
  return date.toISOString().replace('T', ' ').slice(0, 19);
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

export function mailDocument(mail: Pick<Mail, 'to' | 'subject' | 'html'>): string {
  return [
    '<!doctype html>',
    `<html><head><meta charset="utf-8"><title>${escapeHtml(mail.subject)}</title></head>`,
    '<body style="margin:0;padding:24px;background:#f0f1ea">',
    '<div style="max-width:720px;margin:0 auto;padding:24px 32px;background:#ffffff;border:1px solid #dbe0d6;' +
      'border-radius:16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#222a23">',
    `<p style="margin:0 0 16px;color:#505d53;font-size:13px">To: ${escapeHtml(mail.to)}</p>`,
    `<h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(mail.subject)}</h1>`,
    mail.html,
    '</div></body></html>',
  ].join('\n');
}

function option(value: string, selected: string): string {
  return `<option value="${value}"${value === selected ? ' selected' : ''}>${value}</option>`;
}

export function adminPage(): string {
  const failureDescriptions = SEND_FAILURES.map(
    (value) => `<li><code>${value}</code>: ${SEND_FAILURE_DESCRIPTIONS[value]}</li>`,
  ).join('');
  const mailRows = [...mails.values()]
    .reverse()
    .map(
      (mail) => `<tr>
        <td><a href="/admin/mails/${mail.id}"><code>${mail.id}</code></a></td>
        <td>${escapeHtml(mail.to)}</td>
        <td>${escapeHtml(mail.subject)}</td>
        <td><code>${escapeHtml(mail.idempotencyKey)}</code></td>
        <td>${formatTime(mail.acceptedAt)}</td>
      </tr>`,
    )
    .join('');
  const requestRows = requestLog
    .map(
      (entry) => `<tr>
        <td>${formatTime(entry.at)}</td>
        <td><code>${escapeHtml(entry.idempotencyKey)}</code></td>
        <td>${escapeHtml(entry.to)}</td>
        <td>${escapeHtml(entry.subject)}</td>
        <td>${escapeHtml(entry.result)}</td>
        <td>${entry.mailId ? `<a href="/admin/mails/${entry.mailId}"><code>${entry.mailId}</code></a>` : ''}</td>
      </tr>`,
    )
    .join('');

  return layout(
    'Mock mail provider',
    `<h1>Mock mail provider</h1>
    <p>Outbox: <code>${escapeHtml(config.outboxDir)}</code> · <a href="/admin">Refresh</a></p>
    <form method="post" action="/admin/config">
      <fieldset>
        <legend>Behaviour</legend>
        <label>Send message:
          <select name="sendFailure">${SEND_FAILURES.map((value) => option(value, behaviour.sendFailure)).join('')}</select></label>
        <ul>${failureDescriptions}</ul>
        <button>Save</button>
      </fieldset>
    </form>
    <h2>Accepted messages</h2>
    <table><tr><th>ID</th><th>To</th><th>Subject</th><th>Idempotency key</th><th>Accepted</th></tr>${mailRows}</table>
    <h2>Send requests (latest ${config.requestLogSize})</h2>
    <table><tr><th>Time</th><th>Idempotency key</th><th>To</th><th>Subject</th><th>Result</th><th>Message</th></tr>${requestRows}</table>`,
  );
}
