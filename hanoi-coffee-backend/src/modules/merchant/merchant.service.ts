import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CacheService } from '../../common/cache/cache.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import {
  DEFAULT_PAGE_SIZE,
  cursorPageArgs,
  toCursorPage,
} from '../../common/pagination/cursor-pagination.js';
import { REVIEW_STATUS } from '../reviews/review-scoring.js';
import { replaceShopTags, resolveTagIdsOrThrow } from '../shops/shop-tags.js';
import { withProfileCompleteness } from '../shops/shop-profile.js';
import {
  CreateMenuItemDto,
  MAX_CLOSURE_DAYS,
  MAX_MENU_ITEMS,
  OwnerQuickUpdateShopDto,
  OwnerReplyDto,
  OwnerReviewsQueryDto,
  SetTemporaryClosureDto,
  UpdateMenuItemDto,
} from './dto/merchant.dto.js';

export const SHOP_CHANGE_ACTION = {
  QUICK_UPDATE: 'QUICK_UPDATE',
  MENU_CREATE: 'MENU_CREATE',
  MENU_UPDATE: 'MENU_UPDATE',
  MENU_DELETE: 'MENU_DELETE',
  TEMP_CLOSE: 'TEMP_CLOSE',
  REOPEN: 'REOPEN',
} as const;

// Fields of OwnerQuickUpdateShopDto an owner may clear by sending null.
const CLEARABLE_FIELDS = new Set([
  'wifiPassword',
  'parkingInfo',
  'ownerAnnouncementMarkdown',
  'coverImageUrl',
  'beanOriginNote',
]);

const DAY_MS = 24 * 60 * 60 * 1000;

// Same shape as GET merchant/my-shops, so the app can replace the item in place.
const OWNED_SHOP_INCLUDE = {
  menuItems: { orderBy: [{ isMustTry: 'desc' }, { createdAt: 'asc' }] },
  tags: { include: { tag: true }, orderBy: { isPrimaryStyle: 'desc' } },
  _count: { select: { reviews: true, interactions: true } },
} satisfies Prisma.CoffeeShopInclude;

interface Actor {
  id: string;
  role: UserRole;
}

@Injectable()
export class MerchantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly notifications: NotificationsService,
  ) {}

  // Owner actions need more than the SHOP_OWNER role: the shop must be theirs.
  private async findOwnedShopOrThrow(actor: Actor, shopId: string) {
    const shop = await this.prisma.coffeeShop.findUnique({
      where: { id: shopId },
    });
    if (!shop) {
      throw new NotFoundException('Không tìm thấy quán cà phê.');
    }
    if (actor.role !== UserRole.ADMIN && shop.ownerId !== actor.id) {
      throw new ForbiddenException(
        'Bạn chỉ có thể quản lý quán mà bạn là chủ sở hữu đã xác thực.',
      );
    }
    return shop;
  }

  async quickUpdateShop(
    actor: Actor,
    shopId: string,
    dto: OwnerQuickUpdateShopDto,
  ) {
    const defined = Object.entries(dto).filter(([, v]) => v !== undefined);
    if (defined.length === 0) {
      throw new BadRequestException('Không có thông tin nào cần cập nhật.');
    }
    const nullNotAllowed = defined
      .filter(([key, v]) => v === null && !CLEARABLE_FIELDS.has(key))
      .map(([key]) => key);
    if (nullNotAllowed.length > 0) {
      throw new BadRequestException(
        `Không thể xoá trống các trường: ${nullNotAllowed.join(', ')}`,
      );
    }

    const shop = await this.findOwnedShopOrThrow(actor, shopId);
    const priceMin = dto.priceMin ?? shop.priceMin;
    const priceMax = dto.priceMax ?? shop.priceMax;
    if (priceMin > priceMax) {
      throw new BadRequestException(
        'Giá thấp nhất không được lớn hơn giá cao nhất.',
      );
    }

    // Only fields whose value actually changes are written and logged.
    // Tags live in coffee_shop_tags, so they are compared by code, in order.
    const current: Record<string, unknown> = {
      ...shop,
      ...(dto.tagCodes && { tagCodes: await this.currentTagCodes(shopId) }),
    };
    const changes: Record<string, { from: unknown; to: unknown }> = {};
    for (const [key, value] of defined) {
      if (JSON.stringify(current[key]) !== JSON.stringify(value)) {
        changes[key] = { from: current[key], to: value };
      }
    }
    if (Object.keys(changes).length === 0) {
      return withProfileCompleteness(
        await this.prisma.coffeeShop.findUniqueOrThrow({
          where: { id: shopId },
          include: OWNED_SHOP_INCLUDE,
        }),
      );
    }
    const tagIds = changes.tagCodes
      ? await resolveTagIdsOrThrow(this.prisma, dto.tagCodes)
      : null;

    const openTime = dto.openTime ?? shop.openTime;
    const closeTime = dto.closeTime ?? shop.closeTime;
    const isOpen247 = dto.isOpen247 ?? shop.isOpen247;
    const data = Object.fromEntries(
      Object.entries(changes)
        .filter(([key]) => key !== 'tagCodes')
        .map(([key, { to }]) => [key, to]),
    ) as Prisma.CoffeeShopUpdateInput;
    if (changes.openTime || changes.closeTime || changes.isOpen247) {
      data.openingHours = isOpen247
        ? 'Mở cửa 24/7'
        : `${openTime} - ${closeTime}`;
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (tagIds) await replaceShopTags(tx, shopId, tagIds);
      const result = await tx.coffeeShop.update({
        where: { id: shopId },
        data,
        include: OWNED_SHOP_INCLUDE,
      });
      await this.logChange(
        tx,
        shopId,
        actor.id,
        SHOP_CHANGE_ACTION.QUICK_UPDATE,
        changes,
      );
      return result;
    });
    await this.cache.invalidateShops();
    return withProfileCompleteness(updated);
  }

  private async currentTagCodes(shopId: string): Promise<string[]> {
    const tags = await this.prisma.coffeeShopTag.findMany({
      where: { shopId },
      orderBy: [{ isPrimaryStyle: 'desc' }, { tagId: 'asc' }],
      select: { tag: { select: { code: true } } },
    });
    return tags.map((t) => t.tag.code);
  }

  async createMenuItem(actor: Actor, shopId: string, dto: CreateMenuItemDto) {
    await this.findOwnedShopOrThrow(actor, shopId);

    const item = await this.prisma.$transaction(async (tx) => {
      // Serialize creates per shop so two parallel requests can't both pass the limit.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`menu:${shopId}`}))`;
      const count = await tx.shopMenuItem.count({ where: { shopId } });
      if (count >= MAX_MENU_ITEMS) {
        throw new ConflictException(
          `Thực đơn đã đủ ${MAX_MENU_ITEMS} món. Vui lòng xoá bớt món cũ trước.`,
        );
      }
      const created = await tx.shopMenuItem.create({
        data: {
          shopId,
          name: dto.name,
          category: dto.category,
          price: dto.price ?? null,
          description: dto.description ?? null,
          isMustTry: dto.isMustTry ?? false,
          imageUrl: dto.imageUrl ?? null,
        },
      });
      await this.logChange(
        tx,
        shopId,
        actor.id,
        SHOP_CHANGE_ACTION.MENU_CREATE,
        {
          itemId: created.id,
          name: created.name,
        },
      );
      return created;
    });
    await this.cache.invalidateShops();
    return item;
  }

  async updateMenuItem(
    actor: Actor,
    shopId: string,
    itemId: string,
    dto: UpdateMenuItemDto,
  ) {
    const defined = Object.entries(dto).filter(([, v]) => v !== undefined);
    if (defined.length === 0) {
      throw new BadRequestException('Không có thông tin nào cần cập nhật.');
    }
    const nullNotAllowed = defined
      .filter(
        ([key, v]) =>
          v === null && !['price', 'description', 'imageUrl'].includes(key),
      )
      .map(([key]) => key);
    if (nullNotAllowed.length > 0) {
      throw new BadRequestException(
        `Không thể xoá trống các trường: ${nullNotAllowed.join(', ')}`,
      );
    }

    await this.findOwnedShopOrThrow(actor, shopId);
    await this.findMenuItemOrThrow(shopId, itemId);

    const item = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.shopMenuItem.update({
        where: { id: itemId },
        data: Object.fromEntries(defined),
      });
      await this.logChange(
        tx,
        shopId,
        actor.id,
        SHOP_CHANGE_ACTION.MENU_UPDATE,
        {
          itemId,
          name: updated.name,
          fields: defined.map(([key]) => key),
        },
      );
      return updated;
    });
    await this.cache.invalidateShops();
    return item;
  }

  async deleteMenuItem(actor: Actor, shopId: string, itemId: string) {
    await this.findOwnedShopOrThrow(actor, shopId);
    const item = await this.findMenuItemOrThrow(shopId, itemId);

    await this.prisma.$transaction(async (tx) => {
      await tx.shopMenuItem.delete({ where: { id: itemId } });
      await this.logChange(
        tx,
        shopId,
        actor.id,
        SHOP_CHANGE_ACTION.MENU_DELETE,
        {
          itemId,
          name: item.name,
        },
      );
    });
    await this.cache.invalidateShops();
    return { deleted: true, itemId };
  }

  private async findMenuItemOrThrow(shopId: string, itemId: string) {
    const item = await this.prisma.shopMenuItem.findUnique({
      where: { id: itemId },
      select: { id: true, shopId: true, name: true },
    });
    if (!item || item.shopId !== shopId) {
      throw new NotFoundException(
        'Không tìm thấy món trong thực đơn của quán.',
      );
    }
    return item;
  }

  // The shop stays listed but counts as closed (and not "open now") until `until`.
  async setTemporaryClosure(
    actor: Actor,
    shopId: string,
    dto: SetTemporaryClosureDto,
  ) {
    const shop = await this.findOwnedShopOrThrow(actor, shopId);
    const until = new Date(dto.until);
    const now = Date.now();
    if (until.getTime() <= now) {
      throw new BadRequestException('Thời điểm mở lại phải ở tương lai.');
    }
    if (until.getTime() > now + MAX_CLOSURE_DAYS * DAY_MS) {
      throw new BadRequestException(
        `Chỉ có thể tạm nghỉ tối đa ${MAX_CLOSURE_DAYS} ngày. Nếu quán ngừng hoạt động lâu hơn, vui lòng liên hệ Admin.`,
      );
    }
    const wasClosed =
      shop.temporarilyClosedUntil !== null &&
      shop.temporarilyClosedUntil.getTime() > now;
    const note = dto.note?.trim() || null;

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.coffeeShop.update({
        where: { id: shopId },
        data: { temporarilyClosedUntil: until, temporaryClosureNote: note },
        include: OWNED_SHOP_INCLUDE,
      });
      await this.logChange(
        tx,
        shopId,
        actor.id,
        SHOP_CHANGE_ACTION.TEMP_CLOSE,
        {
          until: until.toISOString(),
          note,
        },
      );
      return result;
    });
    await this.cache.invalidateShops();

    // Only tell people once per closure, not on every edit of its end date or note.
    if (!wasClosed) {
      await this.notifyBookmarkersOfClosure(
        updated.id,
        updated.name,
        updated.slug,
        until,
        note,
        shop.ownerId,
      );
    }
    return withProfileCompleteness(updated);
  }

  async clearTemporaryClosure(actor: Actor, shopId: string) {
    const shop = await this.findOwnedShopOrThrow(actor, shopId);
    if (shop.temporarilyClosedUntil === null) {
      return withProfileCompleteness(
        await this.prisma.coffeeShop.findUniqueOrThrow({
          where: { id: shopId },
          include: OWNED_SHOP_INCLUDE,
        }),
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.coffeeShop.update({
        where: { id: shopId },
        data: { temporarilyClosedUntil: null, temporaryClosureNote: null },
        include: OWNED_SHOP_INCLUDE,
      });
      await this.logChange(tx, shopId, actor.id, SHOP_CHANGE_ACTION.REOPEN, {});
      return result;
    });
    await this.cache.invalidateShops();
    return withProfileCompleteness(updated);
  }

  private async notifyBookmarkersOfClosure(
    shopId: string,
    shopName: string,
    slug: string,
    until: Date,
    note: string | null,
    ownerId: string | null,
  ) {
    const bookmarks = await this.prisma.userShopInteraction.findMany({
      where: { shopId, interactionType: 'BOOKMARK' },
      select: { userId: true },
      distinct: ['userId'],
    });
    const recipients = bookmarks
      .map((b) => b.userId)
      .filter((userId) => userId !== ownerId);
    const untilLabel = until.toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
    await this.notifications.notify(recipients, {
      type: 'SHOP_TEMPORARILY_CLOSED',
      title: `${shopName} tạm nghỉ`,
      body: note
        ? `Quán tạm nghỉ đến ${untilLabel}: ${note}`
        : `Quán bạn đã lưu tạm nghỉ đến ${untilLabel}.`,
      data: { shopId, slug },
    });
  }

  async listShopReviews(
    actor: Actor,
    shopId: string,
    query: OwnerReviewsQueryDto,
  ) {
    await this.findOwnedShopOrThrow(actor, shopId);
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;
    const where: Prisma.ExperienceReviewWhereInput = {
      shopId,
      status: REVIEW_STATUS.PUBLISHED,
      ...(query.unreplied && { ownerReply: null }),
    };
    const [rows, unrepliedCount] = await Promise.all([
      this.prisma.experienceReview.findMany({
        ...cursorPageArgs(limit, query.cursor),
        where,
        include: {
          user: { select: { id: true, fullName: true, avatarUrl: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.experienceReview.count({
        where: { shopId, status: REVIEW_STATUS.PUBLISHED, ownerReply: null },
      }),
    ]);
    return {
      ...toCursorPage(rows, limit, (review) => review.id),
      unrepliedCount,
    };
  }

  // One public reply per review; sending again edits it.
  async replyToReview(actor: Actor, reviewId: string, dto: OwnerReplyDto) {
    const review = await this.findReviewForOwnerOrThrow(actor, reviewId);
    if (review.status !== REVIEW_STATUS.PUBLISHED) {
      throw new ConflictException(
        'Đánh giá này đang bị ẩn nên không thể phản hồi.',
      );
    }

    const updated = await this.prisma.experienceReview.update({
      where: { id: reviewId },
      data: { ownerReply: dto.content, ownerReplyAt: new Date() },
    });
    await this.cache.invalidateShops();

    if (review.ownerReply === null) {
      await this.notifications.notify([review.userId], {
        type: 'REVIEW_OWNER_REPLY',
        title: `${review.shop.name} đã phản hồi đánh giá của bạn`,
        body: dto.content,
        data: { reviewId, shopId: review.shopId, slug: review.shop.slug },
      });
    }
    return updated;
  }

  async deleteReviewReply(actor: Actor, reviewId: string) {
    await this.findReviewForOwnerOrThrow(actor, reviewId);
    const updated = await this.prisma.experienceReview.update({
      where: { id: reviewId },
      data: { ownerReply: null, ownerReplyAt: null },
    });
    await this.cache.invalidateShops();
    return updated;
  }

  private async findReviewForOwnerOrThrow(actor: Actor, reviewId: string) {
    const review = await this.prisma.experienceReview.findUnique({
      where: { id: reviewId },
      select: {
        id: true,
        userId: true,
        shopId: true,
        status: true,
        ownerReply: true,
        shop: { select: { name: true, slug: true, ownerId: true } },
      },
    });
    if (!review) {
      throw new NotFoundException('Không tìm thấy đánh giá.');
    }
    if (actor.role !== UserRole.ADMIN && review.shop.ownerId !== actor.id) {
      throw new ForbiddenException(
        'Bạn chỉ có thể phản hồi đánh giá về quán của mình.',
      );
    }
    return review;
  }

  async listChangeLogs(
    actor: Actor,
    shopId: string,
    page: CursorPaginationQueryDto,
  ) {
    await this.findOwnedShopOrThrow(actor, shopId);
    const limit = page.limit ?? DEFAULT_PAGE_SIZE;
    const rows = await this.prisma.shopChangeLog.findMany({
      ...cursorPageArgs(limit, page.cursor),
      where: { shopId },
      include: { actor: { select: { id: true, fullName: true, role: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return toCursorPage(rows, limit, (log) => log.id);
  }

  private async logChange(
    tx: Prisma.TransactionClient,
    shopId: string,
    actorId: string,
    action: string,
    changes: object,
  ) {
    await tx.shopChangeLog.create({
      data: {
        shopId,
        actorId,
        action,
        changes: changes as Prisma.InputJsonValue,
      },
    });
  }
}
