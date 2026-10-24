import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Prisma } from '@prisma/client';
import {
  NearbyShopsQueryDto,
  RecordInteractionDto,
} from './dto/nearby-shops.dto.js';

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
  isOpenNow: boolean;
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

  async findRecommendedNearbyShops(
    query: NearbyShopsQueryDto,
  ): Promise<NearbyShopRow[]> {
    const radius = query.radiusMeters ?? 3000;
    const userPointGeography = Prisma.sql`ST_SetSRID(ST_MakePoint(${query.lng}, ${query.lat}), 4326)::geography`;

    // SQL expression to determine if a shop is currently open based on Hanoi local time (Asia/Ho_Chi_Minh).
    // Handles 24/7 shops, weekly closed days, and overnight business hours (close_time < open_time).
    const isOpenNowSqlExpr = Prisma.sql`(
      cs.is_open_24_7 = TRUE
      OR (
        NOT (UPPER(TO_CHAR(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DY')) = ANY(cs.closed_days))
        AND (
          CASE
            WHEN cs.close_time >= cs.open_time THEN
              TO_CHAR(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') BETWEEN cs.open_time AND cs.close_time
            ELSE
              (TO_CHAR(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') >= cs.open_time
               OR TO_CHAR(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') <= cs.close_time)
          END
        )
      )
    )`;

    const conditions: Prisma.Sql[] = [
      Prisma.sql`cs.status = 'PUBLISHED'`,
      Prisma.sql`ST_DWithin(cs.location, ${userPointGeography}, ${radius})`,
    ];

    // Comprehensive keyword search: matches against shop name, address, summary, or signature menu items
    if (query.keyword && query.keyword.trim() !== '') {
      const searchPattern = `%${query.keyword.trim()}%`;
      conditions.push(Prisma.sql`(
        cs.name ILIKE ${searchPattern}
        OR cs.address_line ILIKE ${searchPattern}
        OR cs.short_summary ILIKE ${searchPattern}
        OR EXISTS (
          SELECT 1 FROM shop_menu_items smi
          WHERE smi.shop_id = cs.id AND smi.name ILIKE ${searchPattern}
        )
      )`);
    }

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
    if (query.openNow === true) {
      conditions.push(isOpenNowSqlExpr);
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
        ${isOpenNowSqlExpr} AS "isOpenNow",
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
        primary_tag.code AS "primaryStyleCode",
        COALESCE(primary_tag.marker_color, '#6F4E37') AS "markerColor",
        ROUND(ST_Distance(cs.location, ${userPointGeography})::numeric, 0)::int AS "distanceMeters",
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
      LIMIT 100;
    `;

    return shops;
  }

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

  // Toggle bookmark: saves or removes a coffee shop from the user's favorites
  async toggleBookmarkShop(userId: string, shopId: string) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
      select: { id: true, name: true, slug: true },
    });

    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê cần lưu.');
    }

    const existingBookmark = await this.prisma.userShopInteraction.findFirst({
      where: {
        userId,
        shopId,
        interactionType: 'BOOKMARK',
      },
    });

    if (existingBookmark) {
      await this.prisma.userShopInteraction.deleteMany({
        where: {
          userId,
          shopId,
          interactionType: 'BOOKMARK',
        },
      });
      return {
        bookmarked: false,
        shopId,
        shopName: shop.name,
        message: `Đã bỏ lưu "${shop.name}" khỏi danh sách yêu thích.`,
      };
    }

    const created = await this.prisma.userShopInteraction.create({
      data: {
        userId,
        shopId,
        interactionType: 'BOOKMARK',
      },
    });

    return {
      bookmarked: true,
      interactionId: created.id.toString(), // Convert BigInt to string for safe JSON serialization
      shopId,
      shopName: shop.name,
      message: `Đã lưu "${shop.name}" vào danh sách yêu thích!`,
    };
  }

  // Retrieve all coffee shops bookmarked by the user
  async getMyBookmarkedShops(userId: string) {
    const bookmarks = await this.prisma.userShopInteraction.findMany({
      where: {
        userId,
        interactionType: 'BOOKMARK',
      },
      include: {
        shop: {
          select: {
            id: true,
            name: true,
            slug: true,
            addressLine: true,
            district: true,
            latitude: true,
            longitude: true,
            openingHours: true,
            priceMin: true,
            priceMax: true,
            overallExperienceScore: true,
            shortSummary: true,
            coverImageUrl: true,
            tags: {
              include: { tag: true },
              orderBy: { isPrimaryStyle: 'desc' },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      count: bookmarks.length,
      items: bookmarks.map((b) => ({
        bookmarkId: b.id.toString(), // Convert BigInt to string for safe JSON serialization
        savedAt: b.createdAt,
        shop: b.shop,
      })),
    };
  }

  // Record user engagement signals (marker view, reading details, navigation/directions, sharing)
  async recordUserInteraction(
    userId: string,
    shopId: string,
    dto: RecordInteractionDto,
  ) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
      select: { id: true },
    });
    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê.');
    }

    const interaction = await this.prisma.userShopInteraction.create({
      data: {
        userId,
        shopId,
        interactionType: dto.interactionType,
        dwellTimeSec: dto.dwellTimeSec ?? 0,
        userLat: dto.userLat,
        userLng: dto.userLng,
      },
    });

    return {
      recorded: true,
      interactionId: interaction.id.toString(), // Convert BigInt to string for safe JSON serialization
      interactionType: interaction.interactionType,
      dwellTimeSec: interaction.dwellTimeSec,
      createdAt: interaction.createdAt,
    };
  }
}
