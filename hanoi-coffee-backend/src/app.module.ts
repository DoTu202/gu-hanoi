import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module.js';
import { CacheModule } from './common/cache/cache.module.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ShopsModule } from './modules/shops/shops.module.js';
import { ModerationModule } from './modules/moderation/moderation.module.js';
import { ReviewsModule } from './modules/reviews/reviews.module.js';
import { ChatModule } from './modules/chat/chat.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { UploadsModule } from './modules/uploads/uploads.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { InsightsModule } from './modules/insights/insights.module.js';
import { MerchantModule } from './modules/merchant/merchant.module.js';
import { MailModule } from './modules/mail/mail.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Default bucket for routes that opt in with ThrottlerGuard (per IP).
    // The mobile app shows `message` from error responses, so it must be Vietnamese.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 20 }],
      errorMessage:
        'Bạn thao tác quá nhanh. Vui lòng đợi khoảng 1 phút rồi thử lại nhé!',
    }),
    PrismaModule,
    CacheModule,
    MailModule,
    AuthModule,
    ShopsModule,
    ModerationModule,
    ReviewsModule,
    ChatModule,
    HealthModule,
    UsersModule,
    UploadsModule,
    NotificationsModule,
    InsightsModule,
    MerchantModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: PrismaExceptionFilter }],
})
export class AppModule {}
