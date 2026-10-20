import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Prisma } from '@prisma/client';
import { NearbyShopsQueryDto } from './dto/nearby-shops.dto.js';

export interface NearbyShopRow {
  id: string;
  name: string;
  slug: string;
  addressLine: string;
  district: string;
  latitude: number;
  longitude: number;
  openingHours: string;
  openTime: string;
  closeTime: string;
  priceMin: number;
  priceMax: number;
  wifiPassword: string | null;
  wifiQuality: string;
  hasCarParking: boolean;
  isPetFriendly: boolean;
  seatingComfort: string;
  powerOutlets: string;
  noiseLevel: string;
  drinkScore: number;
  serviceScore: number;
  spaceScore: number;
  experienceScore: number;
  shortSummary: string;
  coverImageUrl: string | null;
  primaryStyleCode: string | null;
  markerColor: string | null;
  distanceMeters: number;
  recommendationRankScore: number;
}

@Injectable()
export class ShopsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 1. Lấy danh sách 7 nhóm phong cách (Style Tags) kèm số lượng quán đang hoạt động
   */
  async getAllStyleTags() {
    return this.prisma.styleTag.findMany({
      include: {
        _count: {
          select: { shops: true },
        },
      },
      orderBy: { id: 'asc' },
    });
  }

  /**
   * 2. Quét bản đồ PostGIS theo bán kính & xếp hạng gợi ý (Experience-First Recommendation)
   */
  async findRecommendedNearbyShops(
    query: NearbyShopsQueryDto,
  ): Promise<NearbyShopRow[]> {
    const radius = query.radiusMeters ?? 3000;

    // Điểm tọa độ GPS hiện tại của User (NHỚ: Kinh độ lng trước, Vĩ độ lat sau!)
    const userPointGeography = Prisma.sql`ST_SetSRID(ST_MakePoint(${query.lng}, ${query.lat}), 4326)::geography`;

    const conditions: Prisma.Sql[] = [
      Prisma.sql`cs.status = 'PUBLISHED'`,
      Prisma.sql`ST_DWithin(cs.location, ${userPointGeography}, ${radius})`,
    ];

    if (query.district) {
      conditions.push(Prisma.sql`cs.district = ${query.district}`);
    }
    if (query.hasCarParking === true) {
      conditions.push(Prisma.sql`cs.has_car_parking = TRUE`);
    }
    if (query.isPetFriendly === true) {
      conditions.push(Prisma.sql`cs.is_pet_friendly = TRUE`);
    }
    if (query.needsWorkTable === true) {
      conditions.push(
        Prisma.sql`cs.seating_comfort IN ('HIGH_TABLE_WORK', 'ERGONOMIC_SOFA_AND_DESK') AND cs.power_outlets = 'MANY'`,
      );
    }
    if (query.styleCode) {
      conditions.push(Prisma.sql`EXISTS (
        SELECT 1 FROM coffee_shop_tags cst
        INNER JOIN style_tags st ON st.id = cst.tag_id
        WHERE cst.shop_id = cs.id AND st.code = ${query.styleCode}
      )`);
    }

    const whereClause = Prisma.join(conditions, ' AND ');

    const shops = await this.prisma.$queryRaw<NearbyShopRow[]>`
      SELECT
        cs.id,
        cs.name,
        cs.slug,
        cs.address_line AS "addressLine",
        cs.district,
        cs.latitude,
        cs.longitude,
        cs.opening_hours AS "openingHours",
        cs.open_time AS "openTime",
        cs.close_time AS "closeTime",
        cs.price_min AS "priceMin",
        cs.price_max AS "priceMax",
        cs.wifi_password AS "wifiPassword",
        cs.wifi_quality::text AS "wifiQuality",
        cs.has_car_parking AS "hasCarParking",
        cs.is_pet_friendly AS "isPetFriendly",
        cs.seating_comfort::text AS "seatingComfort",
        cs.power_outlets::text AS "powerOutlets",
        cs.noise_level::text AS "noiseLevel",
        cs.editorial_drink_score::float8 AS "drinkScore",
        cs.editorial_service_score::float8 AS "serviceScore",
        cs.editorial_space_score::float8 AS "spaceScore",
        cs.overall_experience_score::float8 AS "experienceScore",
        cs.short_summary AS "shortSummary",
        cs.cover_image_url AS "coverImageUrl",
        -- Lấy mã phong cách chính và màu sắc Marker để vẽ lên bản đồ React Native
        primary_tag.code AS "primaryStyleCode",
        COALESCE(primary_tag.marker_color, '#6F4E37') AS "markerColor",
        -- Tính khoảng cách thực tế (mét) và ép sang kiểu số nguyên ::int
        ROUND(ST_Distance(cs.location, ${userPointGeography})::numeric, 0)::int AS "distanceMeters",
        -- Công thức chấm điểm Gợi Ý (75% Điểm Trải Nghiệm + 25% Ưu tiên khoảng cách gần)
        ROUND((
          (cs.overall_experience_score * 0.75) +
          (EXP(-0.0003 * ST_Distance(cs.location, ${userPointGeography})) * 10 * 0.25)
        )::numeric, 2)::float8 AS "recommendationRankScore"
      FROM coffee_shops cs
      LEFT JOIN LATERAL (
        SELECT st.code, st.marker_color
        FROM coffee_shop_tags cst
        INNER JOIN style_tags st ON st.id = cst.tag_id
        WHERE cst.shop_id = cs.id
        ORDER BY cst.is_primary_style DESC, st.id ASC
        LIMIT 1
      ) primary_tag ON TRUE
      WHERE ${whereClause}
      ORDER BY "recommendationRankScore" DESC, "distanceMeters" ASC
      LIMIT 50;
    `;

    return shops;
  }

  /**
   * 3. Lấy chi tiết quán & bài đánh giá Markdown khi người dùng bấm vào Marker trên bản đồ
   */
  async getShopDetailBySlug(slug: string) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { slug },
      include: {
        tags: {
          include: { tag: true },
          orderBy: { isPrimaryStyle: 'desc' },
        },
        menuItems: {
          orderBy: { isMustTry: 'desc' },
        },
        reviews: {
          where: { status: 'PUBLISHED' },
          take: 15,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: { id: true, fullName: true, avatarUrl: true },
            },
          },
        },
      },
    });

    if (!shop || shop.status !== 'PUBLISHED') {
      throw new NotFoundException(
        `Không tìm thấy quán cà phê với mã định danh "${slug}".`,
      );
    }

    return shop;
  }
}
