import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ShopsService } from './shops.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

// ─── Mock PrismaService ───────────────────────────────────────────────────────
const mockPrisma = {
  styleTag: {
    findMany: vi.fn(),
  },
  coffeeShop: {
    findUnique: vi.fn(),
  },
  $queryRaw: vi.fn(),
};

describe('ShopsService', () => {
  let service: ShopsService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShopsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ShopsService>(ShopsService);
  });

  // ─── getAllStyleTags ────────────────────────────────────────────────────────
  describe('getAllStyleTags()', () => {
    it('trả về danh sách style tags', async () => {
      const mockTags = [
        { id: 1, code: 'SPECIALTY', nameVi: 'Specialty', _count: { shops: 5 } },
        { id: 2, code: 'MATCHA_TEA', nameVi: 'Matcha & Trà', _count: { shops: 3 } },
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

  // ─── getShopDetailBySlug ───────────────────────────────────────────────────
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

      await expect(service.getShopDetailBySlug('slug-khong-ton-tai'))
        .rejects.toThrow(NotFoundException);
    });

    it('ném NotFoundException khi quán chưa PUBLISHED', async () => {
      mockPrisma.coffeeShop.findUnique.mockResolvedValue({
        ...mockShop,
        status: 'DRAFT',
      });

      await expect(service.getShopDetailBySlug('the-note-coffee'))
        .rejects.toThrow(NotFoundException);
    });
  });

  // ─── findRecommendedNearbyShops ────────────────────────────────────────────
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
        radiusMeters: 100, // bán kính rất nhỏ
      });

      expect(result).toEqual([]);
    });
  });
});
