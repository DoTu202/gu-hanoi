import { Global, Module } from '@nestjs/common';
import { MailService } from './mail.service.js';

// Global so any feature module can inject MailService.
@Global()
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
