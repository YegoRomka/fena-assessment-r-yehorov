import { Module } from '@nestjs/common';

import { MessageSendingJob } from './jobs/message-sending.job.js';
import { MailProvider } from './providers/mail-provider.js';
import { MockMailProvider } from './providers/mock-mail.provider.js';

@Module({
  providers: [MessageSendingJob, { provide: MailProvider, useClass: MockMailProvider }],
})
export class MessagesWorkerModule {}
