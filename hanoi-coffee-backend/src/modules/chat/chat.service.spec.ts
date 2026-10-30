import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserRole } from '@prisma/client';
import { ChatService } from './chat.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

const mockNotifications = { notify: vi.fn(), notifyAdmins: vi.fn() };
import { ShopsService } from '../shops/shops.service.js';

const mockShops = { findRecommendedNearbyShops: vi.fn() };

const mockTx = {
  chatMessage: { create: vi.fn() },
  chatConversation: { update: vi.fn() },
};

const mockPrisma = {
  coffeeShop: { findFirst: vi.fn() },
  chatConversation: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  $transaction: vi.fn((cb: (tx: typeof mockTx) => Promise<unknown>) =>
    cb(mockTx),
  ),
};

const baseShop = {
  id: 'shop-1',
  name: 'Nomi Coffee',
  slug: 'nomi-coffee',
  addressLine: '1 Vũ Đức Thận',
  district: 'Long Biên',
  alleyDirectionsNote: null,
  openingHours: '07:00 - 22:00',
  shortSummary: 'Quán test',
  priceMin: 30000,
  priceMax: 60000,
  wifiPassword: null,
  wifiQuality: 'GOOD',
  hasCarParking: false,
  parkingInfo: null,
  isPetFriendly: false,
  seatingComfort: 'ERGONOMIC_MIXED',
  powerOutlets: 'MEDIUM',
  tags: [],
  menuItems: [],
};

describe('ChatService', () => {
  let service: ChatService;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockPrisma.chatConversation.findUnique.mockResolvedValue({ id: 'conv-1' });
    mockTx.chatMessage.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: `msg-${data.senderRole}`, ...data }),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: NotificationsService, useValue: mockNotifications },
        { provide: ShopsService, useValue: mockShops },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  describe('sendDirectMessage()', () => {
    it('không tự trả lời và tăng unreadByOwner khi quán đã có chủ thật', async () => {
      mockPrisma.coffeeShop.findFirst.mockResolvedValue({
        ...baseShop,
        ownerId: 'owner-1',
      });

      const result = await service.sendDirectMessage('user-1', 'nomi-coffee', {
        content: 'Quán còn bàn không?',
      });

      expect(result.ownerReply).toBeNull();
      expect(mockTx.chatMessage.create).toHaveBeenCalledOnce();
      expect(mockNotifications.notify).toHaveBeenCalledWith(
        ['owner-1'],
        expect.objectContaining({
          type: 'CHAT_MESSAGE',
          body: 'Quán còn bàn không?',
          data: { conversationId: 'conv-1', shopId: 'shop-1' },
        }),
      );
      expect(mockTx.chatConversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: expect.objectContaining({
          lastMessageText: 'Quán còn bàn không?',
          unreadByOwner: { increment: 1 },
        }),
      });
    });

    it('trả lời tự động với vai trò AUTO_ASSISTANT khi quán chưa có chủ', async () => {
      mockPrisma.coffeeShop.findFirst.mockResolvedValue({
        ...baseShop,
        ownerId: null,
      });

      const result = await service.sendDirectMessage('user-1', 'nomi-coffee', {
        content: 'Quán có wifi không?',
      });

      expect(result.ownerReply?.senderRole).toBe('AUTO_ASSISTANT');
      expect(mockNotifications.notify).not.toHaveBeenCalled();
      expect(result.ownerReply?.authorLabel).toBe(
        'Nomi Coffee (Trợ lý tự động)',
      );
      const updateData = mockTx.chatConversation.update.mock.calls[0][0].data;
      expect(updateData.unreadByOwner).toBeUndefined();
    });
  });

  describe('getOrCreateConversation()', () => {
    it('trả về N tin mới nhất theo thứ tự thời gian khi có messageLimit', async () => {
      mockPrisma.coffeeShop.findFirst.mockResolvedValue({
        ...baseShop,
        ownerId: null,
      });
      mockPrisma.chatConversation.findUnique.mockResolvedValue({
        id: 'conv-1',
        unreadByUser: 0,
        messages: [{ id: 'm3' }, { id: 'm2' }],
      });

      const result = await service.getOrCreateConversation(
        'user-1',
        'nomi-coffee',
        2,
      );

      expect(mockPrisma.chatConversation.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          include: {
            messages: { orderBy: { createdAt: 'desc' }, take: 2 },
          },
        }),
      );
      expect(result.messages.map((m: { id: string }) => m.id)).toEqual([
        'm2',
        'm3',
      ]);
    });
  });

  describe('markReadByOwner()', () => {
    it('ném ForbiddenException khi hội thoại thuộc quán của chủ khác', async () => {
      mockPrisma.chatConversation.findUnique.mockResolvedValue({
        id: 'conv-1',
        shop: { name: 'Nomi Coffee', ownerId: 'owner-b' },
      });

      await expect(
        service.markReadByOwner('owner-a', UserRole.SHOP_OWNER, 'conv-1'),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrisma.chatConversation.update).not.toHaveBeenCalled();
    });

    it('đặt unreadByOwner về 0 cho chủ quán hợp lệ', async () => {
      mockPrisma.chatConversation.findUnique.mockResolvedValue({
        id: 'conv-1',
        shop: { name: 'Nomi Coffee', ownerId: 'owner-a' },
      });

      const result = await service.markReadByOwner(
        'owner-a',
        UserRole.SHOP_OWNER,
        'conv-1',
      );

      expect(result).toEqual({ conversationId: 'conv-1', unreadByShop: 0 });
      expect(mockPrisma.chatConversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: { unreadByOwner: 0 },
      });
    });
  });
  describe('askAiAssistant()', () => {
    const shopRow = { id: 'shop-1', name: 'Nomi', wifiPassword: 'secret' };

    it('nhận ra cách pha, "yên tĩnh" và "rang tại quán" từ câu hỏi', async () => {
      mockShops.findRecommendedNearbyShops.mockResolvedValue([shopRow]);

      const res = await service.askAiAssistant({
        prompt: 'Tìm quán pour over yên tĩnh, rang tại quán',
      });

      expect(mockShops.findRecommendedNearbyShops).toHaveBeenCalledWith(
        expect.objectContaining({
          brewMethod: 'POUR_OVER',
          quiet: true,
          roastsInHouse: true,
        }),
      );
      expect(res.detectedCriteria).toEqual(
        expect.arrayContaining(['Pha Pour over', 'Yên tĩnh', 'Rang tại quán']),
      );
      expect(res.shops[0].wifiPassword).toBeNull();
    });

    it('chưa quán nào điền hồ sơ thì bỏ các tiêu chí đó, và các bước nới lỏng sau không thêm lại', async () => {
      // Copy each query: the service keeps editing the same object.
      const calls: Record<string, unknown>[] = [];
      mockShops.findRecommendedNearbyShops.mockImplementation((q) => {
        calls.push({ ...q });
        return Promise.resolve([]);
      });

      await service.askAiAssistant({ prompt: 'quán cold brew ở Tây Hồ' });

      expect(calls[0]).toMatchObject({
        brewMethod: 'COLD_BREW',
        district: 'Tây Hồ',
      });
      expect(calls[1].brewMethod).toBeUndefined();
      // The district relaxation that follows keeps the brew method dropped.
      expect(calls.at(-1)).toMatchObject({ district: undefined });
      expect(calls.at(-1)!.brewMethod).toBeUndefined();
    });
  });
});
