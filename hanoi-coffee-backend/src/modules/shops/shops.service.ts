import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CacheService } from '../../common/cache/cache.service.js';
import { Prisma, UserTasteProfile } from '@prisma/client';
import {
  NearbyShopsQueryDto,
  RecordInteractionDto,
} from './dto/nearby-shops.dto.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import {
  cursorPageArgs,
  toCursorPage,
} from '../../common/pagination/cursor-pagination.js';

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
  // Set only while an owner-set closure is active.
  temporarilyClosedUntil: Date | null;
  temporaryClosureNote: string | null;
  priceMin: number;
  priceMax: number;
  wifiPassword: string | null;
  wifiQuality: string;
  hasCarParking: boolean;
  isPetFriendly: boolean;
  seatingComfort: string;
  powerOutlets: string;
  noiseLevel: string;
  hasAc: boolean;
  hasPastryOrFood: boolean;
  strengths: string[];
  brewMethods: string[];
  roastsInHouse: boolean;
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
  // Only present when results are personalized with a taste profile.
  personalizationBoost?: number;
}

// Rank bonus per matching preference. The base rank is roughly 6-9, so a
// shop matching everything gains about 2.4 points.
const TASTE_BOOST = {
  district: 0.6,
  style: 0.6,
  favoriteDrink: 0.3,
  price: 0.3,
  amenity: 0.3,
};

const CACHE_TTL = { styles: 3600, detail: 300, nearby: 60 }; // seconds; nearby is short because of "open now"

// ~11 m; nearby requests are run with rounded coordinates so every request
// sharing a cache key really gets the same result.
const roundCoord = (value: number) => Math.round(value * 1e4) / 1e4;

// Deterministic cache key from the defined query fields.
function nearbyCacheKey(query: NearbyShopsQueryDto): string {
  const entries = Object.entries(query)
    .filter(
      ([, value]) => value !== undefined && value !== false && value !== '',
    )
    .sort(([a], [b]) => a.localeCompare(b));
  return `nearby:${JSON.stringify(entries)}`;
}

@Injectable()
export class ShopsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async getAllStyleTags() {
    return this.cache.getOrSetShops('styles', CACHE_TTL.styles, () =>
      this.prisma.styleTag.findMany({
        include: {
          _count: {
            select: { shops: true },
          },
        },
        orderBy: { id: 'asc' },
      }),
    );
  }

  async findRecommendedNearbyShops(
    query: NearbyShopsQueryDto,
    userId?: string,
  ): Promise<NearbyShopRow[]> {
    return (await this.findNearbyFeed(query, userId)).items;
  }

  // `userId` is only passed for personalized requests; users without a taste
  // profile get the regular ranking, and `personalized` says which one it was.
  // Personalized results are never cached.
  async findNearbyFeed(
    query: NearbyShopsQueryDto,
    userId?: string,
  ): Promise<{ items: NearbyShopRow[]; personalized: boolean }> {
    const tasteProfile = userId
      ? await this.prisma.userTasteProfile.findUnique({ where: { userId } })
      : null;
    if (tasteProfile) {
      const items = await this.queryNearbyShops(
        query,
        this.buildTasteBoost(tasteProfile),
      );
      return { items, personalized: true };
    }

    const rounded = Object.assign(new NearbyShopsQueryDto(), query, {
      lat: roundCoord(query.lat),
      lng: roundCoord(query.lng),
    });
    const items = await this.cache.getOrSetShops(
      nearbyCacheKey(rounded),
      CACHE_TTL.nearby,
      () => this.queryNearbyShops(rounded, null),
    );
    return { items, personalized: false };
  }

  private async queryNearbyShops(
    query: NearbyShopsQueryDto,
    tasteBoost: Prisma.Sql | null,
  ): Promise<NearbyShopRow[]> {
    const radius = query.radiusMeters ?? 3000;
    const userPointGeography = Prisma.sql`ST_SetSRID(ST_MakePoint(${query.lng}, ${query.lat}), 4326)::geography`;

    const isTemporarilyClosedSqlExpr = Prisma.sql`(cs.temporarily_closed_until IS NOT NULL AND cs.temporarily_closed_until > NOW())`;

    // Evaluate opening hours in Hanoi time, including overnight hours, closed
    // days and an owner-set temporary closure.
    const isOpenNowSqlExpr = Prisma.sql`(
      NOT ${isTemporarilyClosedSqlExpr}
      AND (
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
      )
    )`;

    const conditions: Prisma.Sql[] = [
      Prisma.sql`cs.status = 'PUBLISHED'`,
      Prisma.sql`ST_DWithin(cs.location, ${userPointGeography}, ${radius})`,
    ];

    // Search shop names, addresses, summaries, and signature items.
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
    if (query.brewMethod) {
      conditions.push(Prisma.sql`${query.brewMethod} = ANY(cs.brew_methods)`);
    }
    if (query.quiet === true) {
      conditions.push(Prisma.sql`cs.noise_level = 'QUIET'`);
    }
    if (query.roastsInHouse === true) {
      conditions.push(Prisma.sql`cs.roasts_in_house = TRUE`);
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
        CASE WHEN ${isTemporarilyClosedSqlExpr} THEN cs.temporarily_closed_until END AS "temporarilyClosedUntil",
        CASE WHEN ${isTemporarilyClosedSqlExpr} THEN cs.temporary_closure_note END AS "temporaryClosureNote",
        cs.price_min AS "priceMin",
        cs.price_max AS "priceMax",
        cs.wifi_password AS "wifiPassword",
        cs.wifi_quality::text AS "wifiQuality",
        cs.has_car_parking AS "hasCarParking",
        cs.is_pet_friendly AS "isPetFriendly",
        cs.seating_comfort::text AS "seatingComfort",
        cs.power_outlets::text AS "powerOutlets",
        cs.noise_level::text AS "noiseLevel",
        cs.has_ac AS "hasAc",
        cs.has_pastry_or_food AS "hasPastryOrFood",
        cs.strengths,
        cs.brew_methods AS "brewMethods",
        cs.roasts_in_house AS "roastsInHouse",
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
          (EXP(-0.0003 * ST_Distance(cs.location, ${userPointGeography})) * 10 * 0.25) +
          ${tasteBoost ?? Prisma.sql`0`}
        )::numeric, 2)::float8 AS "recommendationRankScore"
        ${tasteBoost ? Prisma.sql`, ROUND((${tasteBoost})::numeric, 2)::float8 AS "personalizationBoost"` : Prisma.empty}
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

  // SQL expression (over `cs`) adding a bonus for each preference the shop matches.
  private buildTasteBoost(profile: UserTasteProfile): Prisma.Sql {
    // The cast matters: with `ELSE 0`, Postgres would type the parameter as integer.
    const bonus = (condition: Prisma.Sql, points: number) =>
      Prisma.sql`CASE WHEN ${condition} THEN ${points}::float8 ELSE 0 END`;

    const terms: Prisma.Sql[] = [
      bonus(
        Prisma.sql`cs.price_min <= ${profile.maxPricePreference}`,
        TASTE_BOOST.price,
      ),
    ];
    if (profile.preferredDistricts.length > 0) {
      terms.push(
        bonus(
          Prisma.sql`cs.district = ANY(${profile.preferredDistricts}::text[])`,
          TASTE_BOOST.district,
        ),
      );
    }
    if (profile.preferredStyles.length > 0) {
      terms.push(
        bonus(
          Prisma.sql`EXISTS (
            SELECT 1 FROM coffee_shop_tags cst
            INNER JOIN style_tags st ON st.id = cst.tag_id
            WHERE cst.shop_id = cs.id AND st.code = ANY(${profile.preferredStyles}::text[])
          )`,
          TASTE_BOOST.style,
        ),
      );
    }
    // Blank names would become '%%' and match every menu; `%`/`_` typed by the
    // user are matched literally.
    const drinkPatterns = profile.favoriteDrinks
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => `%${d.replace(/[\\%_]/g, '\\$&')}%`);
    if (drinkPatterns.length > 0) {
      terms.push(
        bonus(
          Prisma.sql`EXISTS (
            SELECT 1 FROM shop_menu_items smi
            WHERE smi.shop_id = cs.id AND smi.name ILIKE ANY(${drinkPatterns}::text[])
          )`,
          TASTE_BOOST.favoriteDrink,
        ),
      );
    }
    if (profile.needsCarParking) {
      terms.push(bonus(Prisma.sql`cs.has_car_parking`, TASTE_BOOST.amenity));
    }
    if (profile.needsPetFriendly) {
      terms.push(bonus(Prisma.sql`cs.is_pet_friendly`, TASTE_BOOST.amenity));
    }
    if (profile.needsWorkTable) {
      terms.push(
        bonus(
          Prisma.sql`cs.seating_comfort IN ('HIGH_TABLE_WORK', 'ERGONOMIC_SOFA_AND_DESK') AND cs.power_outlets = 'MANY'`,
          TASTE_BOOST.amenity,
        ),
      );
    }

    return Prisma.sql`(${Prisma.join(terms, ' + ')})`;
  }

  async getShopDetailBySlug(slug: string) {
    // Unknown slugs throw inside the loader, so they are never cached.
    return this.cache.getOrSetShops(`detail:${slug}`, CACHE_TTL.detail, () =>
      this.loadShopDetail(slug),
    );
  }

  private async loadShopDetail(slug: string) {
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

  // Toggle a user's bookmark for a shop.
  async toggleBookmarkShop(userId: string, shopId: string) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
      select: { id: true, name: true, slug: true },
    });

    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê cần lưu.');
    }

    return this.prisma.$transaction(async (tx) => {
      // Serialize toggles for the same user+shop so a double tap cannot create duplicate bookmarks.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`bookmark:${userId}:${shopId}`}))`;

      const existingBookmark = await tx.userShopInteraction.findFirst({
        where: {
          userId,
          shopId,
          interactionType: 'BOOKMARK',
        },
      });

      if (existingBookmark) {
        await tx.userShopInteraction.deleteMany({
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

      const created = await tx.userShopInteraction.create({
        data: {
          userId,
          shopId,
          interactionType: 'BOOKMARK',
        },
      });

      return {
        bookmarked: true,
        interactionId: created.id.toString(), // BigInt is not JSON-serializable.
        shopId,
        shopName: shop.name,
        message: `Đã lưu "${shop.name}" vào danh sách yêu thích!`,
      };
    });
  }

  // List a user's bookmarked shops.
  // Without `limit` the full list is returned, as before; with it, one page plus `nextCursor`.
  async getMyBookmarkedShops(
    userId: string,
    page: CursorPaginationQueryDto = {},
  ) {
    const paging = page.limit
      ? cursorPageArgs(page.limit, this.parseBookmarkCursor(page.cursor))
      : {};
    const bookmarks = await this.prisma.userShopInteraction.findMany({
      ...paging,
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
      orderBy: page.limit
        ? [{ createdAt: 'desc' }, { id: 'desc' }]
        : { createdAt: 'desc' },
    });

    const items = bookmarks.map((b) => ({
      bookmarkId: b.id.toString(), // BigInt is not JSON-serializable.
      savedAt: b.createdAt,
      shop: b.shop,
    }));

    if (!page.limit) {
      return { count: items.length, items };
    }
    const result = toCursorPage(items, page.limit, (item) => item.bookmarkId);
    return { count: result.items.length, ...result };
  }

  private parseBookmarkCursor(cursor?: string): bigint | undefined {
    if (cursor === undefined) return undefined;
    if (!/^\d+$/.test(cursor)) {
      throw new BadRequestException('Cursor phân trang không hợp lệ.');
    }
    return BigInt(cursor);
  }

  // Record shop engagement events.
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
      interactionId: interaction.id.toString(), // BigInt is not JSON-serializable.
      interactionType: interaction.interactionType,
      dwellTimeSec: interaction.dwellTimeSec,
      createdAt: interaction.createdAt,
    };
  }
}
