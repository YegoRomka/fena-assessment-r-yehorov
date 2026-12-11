export const FakeSendFailure = {
  None: 'none',
  Temporary: 'temporary',
  Permanent: 'permanent',
  Rejected: 'rejected',
  LostResponse: 'lost_response',
} as const;

export const FakeMailErrorCode = {
  TemporarilyUnavailable: 'temporarily_unavailable',
  InvalidRecipient: 'invalid_recipient',
  BadRequest: 'bad_request',
  NotFound: 'not_found',
} as const;

export const FAKE_MAIL_ID_PREFIX = 'mail_';

export const FAKE_MESSAGES_PATH = '/v1/messages';
