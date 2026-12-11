const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

export function formatDateTime(value: string): string {
  return DATE_TIME_FORMAT.format(new Date(value));
}
