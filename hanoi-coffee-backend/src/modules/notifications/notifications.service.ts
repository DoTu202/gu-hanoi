import { Injectable, Logger } from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ExpoPushClient } from './expo-push.client.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import {
  DEFAULT_PAGE_SIZE,
  cursorPageArgs,
  toCursorPage,
} from '../../common/pagination/cursor-pagination.js';
import { RegisterDeviceDto } from './dto/notifications.dto.js';

export type NotificationType =
  | 'MODERATION_NEW_REQUEST'
  | 'MODERATION_DECISION'
  | 'CHAT_MESSAGE'
  | 'REVIEW_HIDDEN'
  | 'REVIEW_OWNER_REPLY'
  | 'SHOP_TEMPORARILY_CLOSED';

export interface NotificationPayload {
  type: NotificationType;
  title: string;
  body: string;
  // Lets the app open the right screen when the notification is tapped.
  data?: Record<string, string>;
}

const PUSH_BODY_MAX = 160;

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: ExpoPushClient,
  ) {}

  // Never throws: a notification failure must not fail the action that caused it.
  // The inbox rows are written before returning; the push is sent in the background.
  async notify(userIds: string[], payload: NotificationPayload): Promise<void> {
    const recipients = [...new Set(userIds)];
    if (recipients.length === 0) return;

    try {
      const data = { ...payload.data, type: payload.type };
      await this.prisma.notification.createMany({
        data: recipients.map((userId) => ({
          userId,
          type: payload.type,
          title: payload.title,
          body: payload.body,
          data,
        })),
      });
      void this.sendPush(recipients, payload, data);
    } catch (err) {
      this.logger.error(
        `Không tạo được thông báo ${payload.type}: ${String(err)}`,
      );
    }
  }

  async notifyAdmins(payload: NotificationPayload): Promise<void> {
    try {
      const admins = await this.prisma.user.findMany({
        where: { role: UserRole.ADMIN, isActive: true },
        select: { id: true },
      });
      await this.notify(
        admins.map((a) => a.id),
        payload,
      );
    } catch (err) {
      this.logger.error(`Không tìm được Admin để thông báo: ${String(err)}`);
    }
  }

  private async sendPush(
    userIds: string[],
    payload: NotificationPayload,
    data: Record<string, string>,
  ) {
    try {
      const devices = await this.prisma.deviceToken.findMany({
        where: { userId: { in: userIds } },
        select: { token: true },
      });
      const body =
        payload.body.length > PUSH_BODY_MAX
          ? `${payload.body.slice(0, PUSH_BODY_MAX - 1)}…`
          : payload.body;
      const deadTokens = await this.push.send(
        devices.map((d) => ({
          to: d.token,
          title: payload.title,
          body,
          data,
          sound: 'default',
          channelId: 'default',
        })),
      );
      if (deadTokens.length > 0) {
        await this.prisma.deviceToken.deleteMany({
          where: { token: { in: deadTokens } },
        });
      }
    } catch (err) {
      this.logger.warn(`Gửi push thất bại: ${String(err)}`);
    }
  }

  // The same physical device can switch accounts; the token follows the latest user.
  registerDevice(userId: string, dto: RegisterDeviceDto) {
    return this.prisma.deviceToken.upsert({
      where: { token: dto.token },
      create: { userId, token: dto.token, platform: dto.platform },
      update: { userId, platform: dto.platform, lastSeenAt: new Date() },
      select: { token: true, platform: true, lastSeenAt: true },
    });
  }

  async unregisterDevice(userId: string, token: string) {
    const { count } = await this.prisma.deviceToken.deleteMany({
      where: { userId, token },
    });
    return { removed: count > 0 };
  }

  async listMine(userId: string, page: CursorPaginationQueryDto) {
    const limit = page.limit ?? DEFAULT_PAGE_SIZE;
    const rows = await this.prisma.notification.findMany({
      ...cursorPageArgs(limit, page.cursor),
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return toCursorPage(rows, limit, (n) => n.id);
  }

  async unreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, readAt: null },
    });
    return { count };
  }

  async markRead(userId: string, ids?: string[]) {
    const where: Prisma.NotificationWhereInput = {
      userId,
      readAt: null,
      ...(ids && { id: { in: ids } }),
    };
    const { count } = await this.prisma.notification.updateMany({
      where,
      data: { readAt: new Date() },
    });
    return { updated: count };
  }
}
