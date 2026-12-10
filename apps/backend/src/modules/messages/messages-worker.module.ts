import { Module } from '@nestjs/common';

import { MailProvider } from './providers/mail-provider.js';
import { MockMailProvider } from './providers/mock-mail.provider.js';

@Module({
  providers: [{ provide: MailProvider, useClass: MockMailProvider }],
  exports: [MailProvider],
})
export class MessagesWorkerModule {}
