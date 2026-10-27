import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NotificationsService } from './notifications.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ExpoPushClient } from './expo-push.client.js';

const mockPrisma = {
  notification: { createMany: vi.fn(), updateMany: vi.fn() },
  deviceToken: { findMany: vi.fn(), deleteMany: vi.fn(), upsert: vi.fn() },
  user: { findMany: vi.fn() },
};
const mockPush = { send: vi.fn() };

// notify() sends the push in the background; wait for it to settle.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('NotificationsService', () => {
  let service: NotificationsService;
  const payload = {
    type: 'CHAT_MESSAGE' as const,
    title: 'Tin nhắn mới',
    body: 'Xin chào',
    data: { conversationId: 'conv-1' },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.notification.createMany.mockResolvedValue({ count: 1 });
    mockPrisma.deviceToken.findMany.mockResolvedValue([]);
    mockPush.send.mockResolvedValue([]);
    service = new NotificationsService(
      mockPrisma as unknown as PrismaService,
      mockPush as unknown as ExpoPushClient,
    );
  });

  it('ghi hộp thư cho từng người nhận (bỏ trùng) kèm type trong data', async () => {
    await service.notify(['u1', 'u1', 'u2'], payload);

    expect(mockPrisma.notification.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          userId: 'u1',
          data: { conversationId: 'conv-1', type: 'CHAT_MESSAGE' },
        }),
        expect.objectContaining({ userId: 'u2' }),
      ],
    });
  });

  it('không ném lỗi khi ghi thông báo thất bại', async () => {
    mockPrisma.notification.createMany.mockRejectedValue(new Error('db down'));

    await expect(service.notify(['u1'], payload)).resolves.toBeUndefined();
  });

  it('gửi push tới thiết bị đã đăng ký và xoá token đã chết', async () => {
    mockPrisma.deviceToken.findMany.mockResolvedValue([
      { token: 'ExponentPushToken[alive]' },
      { token: 'ExponentPushToken[dead]' },
    ]);
    mockPush.send.mockResolvedValue(['ExponentPushToken[dead]']);

    await service.notify(['u1'], payload);
    await flush();

    expect(mockPush.send).toHaveBeenCalledWith([
      expect.objectContaining({ to: 'ExponentPushToken[alive]', title: 'Tin nhắn mới' }),
      expect.objectContaining({ to: 'ExponentPushToken[dead]' }),
    ]);
    expect(mockPrisma.deviceToken.deleteMany).toHaveBeenCalledWith({
      where: { token: { in: ['ExponentPushToken[dead]'] } },
    });
  });

  it('notifyAdmins chỉ gửi cho Admin đang hoạt động', async () => {
    mockPrisma.user.findMany.mockResolvedValue([{ id: 'admin-1' }]);

    await service.notifyAdmins(payload);

    expect(mockPrisma.user.findMany).toHaveBeenCalledWith({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true },
    });
    expect(mockPrisma.notification.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ userId: 'admin-1' })],
    });
  });

  it('token thiết bị chuyển sang người đăng nhập mới', async () => {
    await service.registerDevice('u2', {
      token: 'ExponentPushToken[abc]',
      platform: 'ios',
    });

    expect(mockPrisma.deviceToken.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { token: 'ExponentPushToken[abc]' },
        update: expect.objectContaining({ userId: 'u2' }),
      }),
    );
  });

  it('markRead chỉ đánh dấu thông báo của chính người dùng', async () => {
    mockPrisma.notification.updateMany.mockResolvedValue({ count: 2 });

    const result = await service.markRead('u1', ['n1', 'n2']);

    expect(result).toEqual({ updated: 2 });
    expect(mockPrisma.notification.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', readAt: null, id: { in: ['n1', 'n2'] } },
      data: { readAt: expect.any(Date) },
    });
  });
});
