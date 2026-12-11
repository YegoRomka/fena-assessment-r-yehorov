export const FakeSendFailure = {
  None: 'none',
  Temporary: 'temporary',
} as const;

export const FakeMailErrorCode = {
  TemporarilyUnavailable: 'temporarily_unavailable',
  NotFound: 'not_found',
} as const;

export const FAKE_MAIL_ID_PREFIX = 'mail_';

export const FAKE_MESSAGES_PATH = '/v1/messages';
