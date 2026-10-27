import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { ShopsService } from './shops.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CacheService } from '../../common/cache/cache.service.js';
const mockCache = {
  getOrSetShops: vi.fn(
    (_key: string, _ttl: number, loader: () => Promise<unknown>) => loader(),
  ),
  invalidateShops: vi.fn(),
};

const mockPrisma = {
  styleTag: {
    findMany: vi.fn(),
  },
  coffeeShop: {
    findUnique: vi.fn(),
  },
  userTasteProfile: {
    findUnique: vi.fn(),
  },
  $queryRaw: vi.fn(),
};

const tasteProfile = (overrides: Record<string, unknown> = {}) => ({
  userId: 'u1',
  preferredDistricts: [],
  preferredStyles: [],
  favoriteDrinks: [],
  needsCarParking: false,
  needsWorkTable: false,
  needsPetFriendly: false,
  maxPricePreference: 100000,
  updatedAt: new Date(),
  ...overrides,
});

// Rebuilds the tagged-template call so nested Prisma.sql fragments are flattened.
const lastQuery = () => {
  const [strings, ...values] = mockPrisma.$queryRaw.mock.calls.at(-1)!;
  return Prisma.sql(strings, ...values);
};

describe('ShopsService', () => {
  let service: ShopsService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShopsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
      ],
    }).compile();

    service = module.get<ShopsService>(ShopsService);
  });

  describe('getAllStyleTags()', () => {
    it('trả về danh sách style tags', async () => {
      const mockTags = [
        { id: 1, code: 'SPECIALTY', nameVi: 'Specialty', _count: { shops: 5 } },
        {
          id: 2,
          code: 'MATCHA_TEA',
          nameVi: 'Matcha & Trà',
          _count: { shops: 3 },
        },
      ];
      mockPrisma.styleTag.findMany.mockResolvedValue(mockTags);

      const result = await service.getAllStyleTags();

      expect(result).toHaveLength(2);
      expect(result[0].code).toBe('SPECIALTY');
      expect(mockPrisma.styleTag.findMany).toHaveBeenCalledOnce();
      expect(mockPrisma.styleTag.findMany).toHaveBeenCalledWith({
        include: { _count: { select: { shops: true } } },
        orderBy: { id: 'asc' },
      });
    });

    it('trả về mảng rỗng nếu chưa có dữ liệu', async () => {
      mockPrisma.styleTag.findMany.mockResolvedValue([]);
      const result = await service.getAllStyleTags();
      expect(result).toEqual([]);
    });
  });

  describe('getShopDetailBySlug()', () => {
    const mockShop = {
      id: 'uuid-1',
      slug: 'the-note-coffee',
      name: 'The Note Coffee',
      status: 'PUBLISHED',
      tags: [],
      menuItems: [],
      reviews: [],
    };

    it('trả về chi tiết quán khi slug hợp lệ', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(mockShop);

      const result = await service.getShopDetailBySlug('the-note-coffee');

      expect(result.slug).toBe('the-note-coffee');
      expect(result.status).toBe('PUBLISHED');
    });

    it('ném NotFoundException khi slug không tồn tại', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue(null);

      await expect(
        service.getShopDetailBySlug('slug-khong-ton-tai'),
      ).rejects.toThrow(NotFoundException);
    });

    it('ném NotFoundException khi quán chưa PUBLISHED', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        ...mockShop,
        status: 'DRAFT',
      });

      await expect(
        service.getShopDetailBySlug('the-note-coffee'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findRecommendedNearbyShops()', () => {
    it('trả về danh sách quán gần vị trí GPS', async () => {
      const mockRows = [
        {
          id: 'uuid-1',
          name: 'Quán A',
          distanceMeters: 500,
          recommendationRankScore: 8.5,
        },
      ];
      mockPrisma.$queryRaw.mockResolvedValue(mockRows);

      const result = await service.findRecommendedNearbyShops({
        lat: 21.0285,
        lng: 105.8542,
        radiusMeters: 3000,
      });

      expect(result).toHaveLength(1);
      expect(result[0].distanceMeters).toBe(500);
    });

    it('trả về mảng rỗng khi không có quán trong bán kính', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);

      const result = await service.findRecommendedNearbyShops({
        lat: 21.0285,
        lng: 105.8542,
        radiusMeters: 100,
      });

      expect(result).toEqual([]);
    });
  });

  describe('findNearbyFeed()', () => {
    const query = { lat: 21.0285, lng: 105.8542, radiusMeters: 3000 };

    it('user có hồ sơ Gu: xếp hạng cá nhân hoá, không dùng cache', async () => {
      mockPrisma.userTasteProfile.findUnique.mockResolvedValue(
        tasteProfile({ preferredDistricts: ['Tây Hồ'] }),
      );
      mockPrisma.$queryRaw.mockResolvedValue([]);

      const feed = await service.findNearbyFeed(query, 'u1');

      expect(feed.personalized).toBe(true);
      expect(mockCache.getOrSetShops).not.toHaveBeenCalled();
      expect(lastQuery().sql).toContain('"personalizationBoost"');
    });

    it('user chưa lưu Gu: personalized=false và dùng kết quả thường (có cache)', async () => {
      mockPrisma.userTasteProfile.findUnique.mockResolvedValue(null);
      mockPrisma.$queryRaw.mockResolvedValue([]);

      const feed = await service.findNearbyFeed(query, 'u1');

      expect(feed.personalized).toBe(false);
      expect(mockCache.getOrSetShops).toHaveBeenCalled();
      expect(lastQuery().sql).not.toContain('"personalizationBoost"');
    });

    it('khách vãng lai không truy vấn hồ sơ Gu', async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);
      const feed = await service.findNearbyFeed(query);
      expect(feed.personalized).toBe(false);
      expect(mockPrisma.userTasteProfile.findUnique).not.toHaveBeenCalled();
    });

    it('món yêu thích rỗng bị bỏ qua; % và _ được so khớp đúng nghĩa đen', async () => {
      mockPrisma.userTasteProfile.findUnique.mockResolvedValue(
        tasteProfile({ favoriteDrinks: ['', '   ', 'Cold Brew', '50%_off'] }),
      );
      mockPrisma.$queryRaw.mockResolvedValue([]);

      await service.findNearbyFeed(query, 'u1');

      const patterns = lastQuery().values.find(Array.isArray);
      expect(patterns).toEqual(['%Cold Brew%', '%50\\%\\_off%']);
    });

    it('chỉ có món rỗng thì không cộng điểm món cho quán nào', async () => {
      mockPrisma.userTasteProfile.findUnique.mockResolvedValue(
        tasteProfile({ favoriteDrinks: ['', ' '] }),
      );
      mockPrisma.$queryRaw.mockResolvedValue([]);

      await service.findNearbyFeed(query, 'u1');

      expect(lastQuery().sql).not.toContain('ILIKE ANY');
    });
  });
});
