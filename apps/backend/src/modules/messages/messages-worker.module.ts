import { Module } from '@nestjs/common';

import { MailProvider } from './mail-provider.js';
import { MessagesDispatcher } from './messages.dispatcher.js';
import { MockMailProvider } from './mock-mail.provider.js';

@Module({
  providers: [MessagesDispatcher, { provide: MailProvider, useClass: MockMailProvider }],
})
export class MessagesWorkerModule {}
