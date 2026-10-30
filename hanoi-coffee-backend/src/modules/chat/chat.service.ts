import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ShopsService, NearbyShopRow } from '../shops/shops.service.js';
import { hideWifiPassword } from '../shops/hide-wifi-password.js';
import { AskAiAssistantDto, SendDirectMessageDto } from './dto/chat.dto.js';
import { NearbyShopsQueryDto } from '../shops/dto/nearby-shops.dto.js';
import { CursorPaginationQueryDto } from '../../common/pagination/cursor-pagination.dto.js';
import {
  cursorPageArgs,
  toCursorPage,
} from '../../common/pagination/cursor-pagination.js';

const DISTRICT_PATTERNS: Array<{ district: string; aliases: string[] }> = [
  {
    district: 'Hoàn Kiếm',
    aliases: [
      'hoàn kiếm',
      'hoan kiem',
      'phố cổ',
      'pho co',
      'nhà thờ',
      'hồ gươm',
    ],
  },
  {
    district: 'Ba Đình',
    aliases: ['ba đình', 'ba dinh', 'lăng bác', 'vạn bảo', 'liễu giai'],
  },
  {
    district: 'Tây Hồ',
    aliases: [
      'tây hồ',
      'tay ho',
      'hồ tây',
      'ho tay',
      'quảng an',
      'tô ngọc vân',
    ],
  },
  {
    district: 'Đống Đa',
    aliases: ['đống đa', 'dong da', 'chùa láng', 'đặng văn ngữ', 'thái hà'],
  },
  {
    district: 'Hai Bà Trưng',
    aliases: [
      'hai bà trưng',
      'hai ba trung',
      'triệu việt vương',
      'bùi thị xuân',
    ],
  },
  {
    district: 'Long Biên',
    aliases: ['long biên', 'long bien', 'ngọc thụy', 'vũ đức thận'],
  },
  {
    district: 'Cầu Giấy',
    aliases: [
      'cầu giấy',
      'cau giay',
      'trần duy hưng',
      'nghĩa tân',
      'dịch vọng',
    ],
  },
  {
    district: 'Hà Đông',
    aliases: ['hà đông', 'ha dong', 'văn quán', 'mộ lao'],
  },
  {
    district: 'Hoàng Mai',
    aliases: ['hoàng mai', 'hoang mai', 'linh đàm', 'định công'],
  },
  {
    district: 'Bắc Từ Liêm',
    aliases: ['bắc từ liêm', 'bac tu liem', 'ngoại giao đoàn'],
  },
];

const STYLE_PATTERNS: Array<{
  code: string;
  labelVi: string;
  keywords: string[];
}> = [
  {
    code: 'MATCHA_TEA',
    labelVi: 'Ceremonial Matcha & Trà',
    keywords: ['matcha', 'houjicha', 'kyoto', 'uji', 'trà đạo', 'whisk'],
  },
  {
    code: 'BAKERY_BRUNCH',
    labelVi: 'Bakery & Brunch',
    keywords: [
      'bánh',
      'croissant',
      'brunch',
      'pastry',
      'tiramisu',
      'sourdough',
      'ăn sáng',
    ],
  },
  {
    code: 'WORK_STUDY',
    labelVi: 'Workdate & Deadline',
    keywords: [
      'làm việc',
      'lam viec',
      'deadline',
      'học bài',
      'đọc sách',
      'laptop',
      'yên tĩnh',
      'yen tinh',
      'workdate',
    ],
  },
  {
    code: 'VILLA_GARDEN',
    labelVi: 'Biệt Thự & Sân Vườn',
    keywords: [
      'biệt thự',
      'biet thu',
      'sân vườn',
      'san vuon',
      'cây xanh',
      'thoáng mát',
      'ngoài trời',
      'villa',
    ],
  },
  {
    code: 'HIDDEN_ALLEY',
    labelVi: 'Hidden Ngõ Nhỏ',
    keywords: [
      'ngõ nhỏ',
      'hidden',
      'ẩn mình',
      'khu tập thể',
      'vintage',
      'núp hẻm',
    ],
  },
  {
    code: 'CAFE_WINE',
    labelVi: 'Cafe & Wine Bar',
    keywords: ['wine', 'rượu vang', 'cocktail', 'chill tối', 'hẹn hò tối'],
  },
  {
    code: 'SPECIALTY',
    labelVi: 'Specialty & Roastery',
    keywords: [
      'specialty',
      'pour over',
      'cold brew',
      'arabica',
      'roastery',
      'rang xay',
      'hand brew',
      'espresso',
      'ethiopia',
    ],
  },
];

// Brew methods owners list in their shop profile (BREW_METHODS).
const BREW_METHOD_PATTERNS: Array<{
  code: string;
  labelVi: string;
  keywords: string[];
}> = [
  {
    code: 'POUR_OVER',
    labelVi: 'Pour over',
    keywords: ['pour over', 'pour-over', 'v60', 'hand brew', 'drip'],
  },
  { code: 'COLD_BREW', labelVi: 'Cold brew', keywords: ['cold brew'] },
  { code: 'PHIN', labelVi: 'Cà phê phin', keywords: ['phin'] },
  { code: 'AEROPRESS', labelVi: 'Aeropress', keywords: ['aeropress'] },
  { code: 'SIPHON', labelVi: 'Siphon', keywords: ['siphon', 'syphon'] },
  { code: 'MOKA_POT', labelVi: 'Moka pot', keywords: ['moka'] },
  { code: 'FRENCH_PRESS', labelVi: 'French press', keywords: ['french press'] },
  { code: 'ESPRESSO', labelVi: 'Espresso', keywords: ['espresso'] },
];

const QUIET_KEYWORDS = [
  'yên tĩnh',
  'yen tinh',
  'yên ắng',
  'im lặng',
  'không ồn',
];
const ROASTS_IN_HOUSE_KEYWORDS = [
  'rang tại quán',
  'rang tại chỗ',
  'tự rang',
  'roastery',
];

const DRINK_KEYWORD_CANDIDATES = [
  'cà phê muối',
  'cà phê trứng',
  'dirty',
  'kombucha',
  'latte',
  'americano',
  'bạc xỉu',
  'phê nâu',
  'flan',
  'canelé',
  'bagel',
];

// Conversations seeded for a user who has none yet.
const STARTER_SHOP_SLUGS = [
  'nomi-coffee-bar-vu-duc-than',
  'dong-dong-ngo-van-so',
  'gain-hanoi-phu-doan',
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shopsService: ShopsService,
    private readonly notifications: NotificationsService,
  ) {}

  async askAiAssistant(dto: AskAiAssistantDto) {
    const rawPrompt = dto.prompt.trim();
    const lower = rawPrompt.toLowerCase();

    const query: NearbyShopsQueryDto = {
      lat: dto.lat ?? 21.0285,
      lng: dto.lng ?? 105.8542,
      radiusMeters: dto.radiusMeters ?? 15000,
    };

    const detectedCriteria: string[] = [];

    // Detect district.
    for (const d of DISTRICT_PATTERNS) {
      if (d.aliases.some((alias) => lower.includes(alias))) {
        query.district = d.district;
        detectedCriteria.push(`Quận ${d.district}`);
        break;
      }
    }

    // Detect amenities.
    if (
      lower.includes('ô tô') ||
      lower.includes('oto') ||
      lower.includes('xe hơi') ||
      lower.includes('đỗ xe')
    ) {
      query.hasCarParking = true;
      detectedCriteria.push('Có chỗ đỗ ô tô');
    }

    if (
      lower.includes('bàn cao') ||
      lower.includes('ổ điện') ||
      lower.includes('o dien') ||
      lower.includes('laptop') ||
      lower.includes('làm việc') ||
      lower.includes('lam viec') ||
      lower.includes('deadline')
    ) {
      query.needsWorkTable = true;
      detectedCriteria.push('Bàn làm việc & Nhiều ổ điện');
    }

    if (
      lower.includes('pet') ||
      lower.includes('thú cưng') ||
      lower.includes('chó') ||
      lower.includes('mèo')
    ) {
      query.isPetFriendly = true;
      detectedCriteria.push('Pet-friendly');
    }

    if (
      lower.includes('đang mở') ||
      lower.includes('mở cửa') ||
      lower.includes('giờ này')
    ) {
      query.openNow = true;
      detectedCriteria.push('Đang mở cửa');
    }

    // Detect style tags.
    for (const st of STYLE_PATTERNS) {
      if (st.keywords.some((kw) => lower.includes(kw))) {
        query.styleCode = st.code;
        detectedCriteria.push(st.labelVi);
        break;
      }
    }

    // Detect drink keywords.
    for (const drinkKw of DRINK_KEYWORD_CANDIDATES) {
      if (lower.includes(drinkKw)) {
        query.keyword = drinkKw;
        detectedCriteria.push(`Món: ${drinkKw}`);
        break;
      }
    }

    // Detect the coffee and quietness details from owner profiles.
    for (const bm of BREW_METHOD_PATTERNS) {
      if (bm.keywords.some((kw) => lower.includes(kw))) {
        query.brewMethod = bm.code;
        detectedCriteria.push(`Pha ${bm.labelVi}`);
        break;
      }
    }
    if (QUIET_KEYWORDS.some((kw) => lower.includes(kw))) {
      query.quiet = true;
      detectedCriteria.push('Yên tĩnh');
    }
    if (ROASTS_IN_HOUSE_KEYWORDS.some((kw) => lower.includes(kw))) {
      query.roastsInHouse = true;
      detectedCriteria.push('Rang tại quán');
    }

    let matchedShops: NearbyShopRow[] =
      await this.shopsService.findRecommendedNearbyShops(query);
    let usedRelaxedFallback = false;

    // Relax filters incrementally when no shops match.
    if (matchedShops.length === 0 && query.keyword) {
      const relaxed = { ...query, keyword: undefined };
      matchedShops =
        await this.shopsService.findRecommendedNearbyShops(relaxed);
      usedRelaxedFallback = true;
    }
    // Few owners have filled in their profile yet, so drop those details next,
    // for the later steps too (they start again from `query`).
    if (
      matchedShops.length === 0 &&
      (query.brewMethod || query.quiet || query.roastsInHouse)
    ) {
      query.brewMethod = undefined;
      query.quiet = undefined;
      query.roastsInHouse = undefined;
      matchedShops = await this.shopsService.findRecommendedNearbyShops({
        ...query,
        keyword: undefined,
      });
      usedRelaxedFallback = true;
    }
    if (matchedShops.length === 0 && query.needsWorkTable && query.styleCode) {
      const relaxed = { ...query, styleCode: undefined };
      matchedShops =
        await this.shopsService.findRecommendedNearbyShops(relaxed);
      usedRelaxedFallback = true;
    }
    if (matchedShops.length === 0 && query.district) {
      const relaxed = { ...query, district: undefined };
      matchedShops =
        await this.shopsService.findRecommendedNearbyShops(relaxed);
      usedRelaxedFallback = true;
    }

    const topShops = matchedShops.slice(0, 4);

    let replyText: string;
    if (topShops.length === 0) {
      replyText =
        'Mình chưa tìm thấy quán khớp hoàn toàn với tất cả tiêu chí này. Bạn thử giảm bớt một điều kiện lọc (như đỗ ô tô hoặc quận cụ thể) để mình gợi ý thêm nhé!';
    } else {
      const criteriaSummary =
        detectedCriteria.length > 0
          ? `theo tiêu chí [${detectedCriteria.join(' • ')}]`
          : 'dựa trên điểm Trải nghiệm & khoảng cách gần bạn nhất';
      const top1 = topShops[0];
      const relaxNotice = usedRelaxedFallback
        ? ' (mình đã mở rộng nhẹ phạm vi lọc để chọn được quán chất lượng nhất cho bạn)'
        : '';

      replyText =
        `Mình tìm thấy ${matchedShops.length} quán phù hợp ${criteriaSummary}${relaxNotice}. ` +
        `Nổi bật nhất là **${top1.name}** (${top1.addressLine}, ${top1.district}) với điểm tổng ${top1.experienceScore}/10 ` +
        `(Đồ uống ${top1.drinkScore} • Phục vụ ${top1.serviceScore} • Không gian ${top1.spaceScore}). Dưới đây là ${topShops.length} lựa chọn hàng đầu:`;
    }

    return {
      prompt: rawPrompt,
      detectedCriteria,
      totalMatched: matchedShops.length,
      replyText,
      // The assistant is public (no login), so no Wi-Fi passwords in its cards.
      shops: topShops.map(hideWifiPassword),
    };
  }

  private async resolveShopByIdOrSlug(shopIdOrSlug: string) {
    const isUuid = UUID_REGEX.test(shopIdOrSlug);
    const shop = await this.prisma.coffeeShop.findFirst({
      where: isUuid
        ? { id: shopIdOrSlug, status: 'PUBLISHED' }
        : { slug: shopIdOrSlug, status: 'PUBLISHED' },
      include: {
        tags: {
          include: { tag: true },
          orderBy: { isPrimaryStyle: 'desc' },
        },
        menuItems: {
          orderBy: { isMustTry: 'desc' },
          take: 5,
        },
      },
    });

    if (!shop) {
      throw new NotFoundException(
        `Không tìm thấy quán cà phê "${shopIdOrSlug}".`,
      );
    }
    return shop;
  }

  private buildInitialShopGreeting(shop: {
    name: string;
    addressLine: string;
    district: string;
    openingHours: string;
    shortSummary: string;
    menuItems?: Array<{ name: string }>;
  }): string {
    const signatureNames = (shop.menuItems || [])
      .slice(0, 2)
      .map((m) => m.name)
      .join(' & ');
    const menuLine = signatureNames
      ? ` Hôm nay quán đang có món signature **${signatureNames}** rất được yêu thích.`
      : '';
    return (
      `Chào bạn! Mình là đại diện **${shop.name}** (${shop.addressLine}, Quận ${shop.district} • Mở cửa ${shop.openingHours}).` +
      `${menuLine} Bạn cần hỏi chỗ đỗ xe, giữ bàn, ổ điện làm việc hay menu cứ nhắn quán nhé!`
    );
  }

  private buildSmartOwnerReply(
    userContent: string,
    shop: {
      name: string;
      addressLine: string;
      district: string;
      alleyDirectionsNote: string | null;
      openingHours: string;
      priceMin: number;
      priceMax: number;
      wifiPassword: string | null;
      wifiQuality: string;
      hasCarParking: boolean;
      parkingInfo: string | null;
      isPetFriendly: boolean;
      seatingComfort: string;
      powerOutlets: string;
      menuItems?: Array<{ name: string; price: number | null }>;
    },
  ): string {
    const lower = userContent.toLowerCase();

    if (
      lower.includes('đỗ xe') ||
      lower.includes('ô tô') ||
      lower.includes('oto') ||
      lower.includes('xe máy') ||
      lower.includes('gửi xe')
    ) {
      const carStatus = shop.hasCarParking
        ? 'Quán **có chỗ đỗ ô tô** thuận tiện'
        : 'Hiện khu vực trước quán ưu tiên đỗ xe máy (ô tô nên gửi bãi lân cận)';
      const detail = shop.parkingInfo ? ` Chi tiết: ${shop.parkingInfo}.` : '';
      const alley = shop.alleyDirectionsNote
        ? ` Chỉ dẫn đường vào: ${shop.alleyDirectionsNote}.`
        : '';
      return `Dạ về chỗ gửi xe tại **${shop.name}** (${shop.addressLine}): ${carStatus}.${detail}${alley}`;
    }

    if (
      lower.includes('wifi') ||
      lower.includes('làm việc') ||
      lower.includes('ổ điện') ||
      lower.includes('laptop') ||
      lower.includes('bàn')
    ) {
      const wifiPass = shop.wifiPassword || 'Free tại quầy';
      const outletText =
        shop.powerOutlets === 'MANY'
          ? 'rất nhiều ổ điện ở hầu hết các bàn'
          : shop.powerOutlets === 'MEDIUM'
            ? 'có ổ điện ở khu vực bàn dài & góc tường'
            : 'số lượng ổ điện vừa phải';
      return (
        `Dạ tại **${shop.name}** có không gian ngồi làm việc thoải mái, ${outletText}. ` +
        `Mật khẩu Wifi của quán là \`${wifiPass}\` (chất lượng kết nối: ${shop.wifiQuality}). Bạn mang laptop qua ngồi làm việc yên tâm nhé!`
      );
    }

    if (
      lower.includes('mấy giờ') ||
      lower.includes('giờ mở') ||
      lower.includes('đóng cửa') ||
      lower.includes('mở cửa') ||
      lower.includes('tối nay')
    ) {
      return (
        `Dạ khung giờ hoạt động hàng ngày của **${shop.name}** là **${shop.openingHours}** ạ. ` +
        `Hiện tại bàn trong nhà và khu vực quầy bar tại ${shop.addressLine}, ${shop.district} vẫn còn chỗ đẹp, mời bạn ghé chơi nhé!`
      );
    }

    if (
      lower.includes('menu') ||
      lower.includes('món') ||
      lower.includes('giá') ||
      lower.includes('uống gì') ||
      lower.includes('ngon')
    ) {
      const items = (shop.menuItems || [])
        .map((m) =>
          m.price ? `${m.name} (${Math.round(m.price / 1000)}k)` : m.name,
        )
        .join(', ');
      const priceRange = `${Math.round(shop.priceMin / 1000)}k – ${Math.round(shop.priceMax / 1000)}k`;
      return (
        `Dạ mức giá đồ uống tại **${shop.name}** dao động từ **${priceRange}**. ` +
        (items
          ? `Các món Signature bạn nhất định nên thử là: **${items}**. `
          : '') +
        `Bạn thích vị đậm đà, thanh mát hay béo ngậy để barista tư vấn kỹ hơn ạ?`
      );
    }

    if (
      lower.includes('pet') ||
      lower.includes('thú cưng') ||
      lower.includes('chó') ||
      lower.includes('mèo')
    ) {
      return shop.isPetFriendly
        ? `Dạ **${shop.name}** hoàn toàn **Pet-friendly** ạ! Bạn có thể dẫn các bé thú cưng qua chơi cùng thoải mái nhé.`
        : `Dạ hiện không gian trong nhà của **${shop.name}** khá ấm cúng nên hạn chế thú cưng, mong bạn thông cảm giúp quán nhé ạ!`;
    }

    return (
      `Dạ cảm ơn bạn đã nhắn cho **${shop.name}** (${shop.addressLine}, ${shop.district})! ` +
      `Quán mở cửa khung giờ **${shop.openingHours}**, giá từ ${Math.round(shop.priceMin / 1000)}k–${Math.round(shop.priceMax / 1000)}k. ` +
      `Quán đã ghi nhận lời nhắn của bạn, khi tới quán bạn cứ báo nhân viên tại quầy để được hỗ trợ chu đáo nhất nhé!`
    );
  }

  // Without `limit` the full list is returned, as before; with it, one page plus `nextCursor`.
  async getUserConversations(
    userId: string,
    page: CursorPaginationQueryDto = {},
  ) {
    let conversations = await this.findUserConversations(userId, page);

    // Preload conversations with popular shops for new users (first page only).
    if (conversations.length === 0 && !page.cursor) {
      for (const slug of STARTER_SHOP_SLUGS) {
        try {
          await this.getOrCreateConversation(userId, slug);
        } catch {
          // Skip missing starter shops.
        }
      }
      conversations = await this.findUserConversations(userId, page);
    }

    const items = conversations.map((c) => ({
      conversationId: c.id,
      lastMessageText: c.lastMessageText,
      lastMessageAt: c.lastMessageAt,
      unreadByUser: c.unreadByUser,
      shop: {
        id: c.shop.id,
        name: c.shop.name,
        slug: c.shop.slug,
        addressLine: c.shop.addressLine,
        district: c.shop.district,
        openingHours: c.shop.openingHours,
        coverImageUrl: c.shop.coverImageUrl,
        hasCarParking: c.shop.hasCarParking,
        wifiPassword: c.shop.wifiPassword,
        primaryStyleCode: c.shop.tags?.[0]?.tag?.code ?? 'SPECIALTY',
      },
    }));

    if (!page.limit) {
      return { count: items.length, items };
    }
    const result = toCursorPage(
      items,
      page.limit,
      (item) => item.conversationId,
    );
    return { count: result.items.length, ...result };
  }

  private findUserConversations(
    userId: string,
    page: CursorPaginationQueryDto,
  ) {
    return this.prisma.chatConversation.findMany({
      ...(page.limit ? cursorPageArgs(page.limit, page.cursor) : {}),
      where: { userId },
      include: {
        shop: {
          select: {
            id: true,
            name: true,
            slug: true,
            addressLine: true,
            district: true,
            openingHours: true,
            coverImageUrl: true,
            hasCarParking: true,
            wifiPassword: true,
            tags: {
              include: { tag: true },
              orderBy: { isPrimaryStyle: 'desc' },
              take: 1,
            },
          },
        },
      },
      orderBy: page.limit
        ? [{ lastMessageAt: 'desc' }, { id: 'desc' }]
        : { lastMessageAt: 'desc' },
    });
  }

  async getOrCreateConversation(
    userId: string,
    shopIdOrSlug: string,
    messageLimit?: number,
  ) {
    const shop = await this.resolveShopByIdOrSlug(shopIdOrSlug);

    let conversation = await this.prisma.chatConversation.findUnique({
      where: {
        uq_chat_user_shop: {
          userId,
          shopId: shop.id,
        },
      },
      include: {
        messages: this.messageWindow(messageLimit),
      },
    });

    if (!conversation) {
      const greeting = this.buildInitialShopGreeting(shop);
      conversation = await this.prisma.chatConversation.create({
        data: {
          userId,
          shopId: shop.id,
          lastMessageText: greeting,
          lastMessageAt: new Date(),
          messages: {
            create: {
              senderRole: 'AUTO_ASSISTANT',
              authorLabel: this.autoAssistantLabel(shop.name),
              content: greeting,
              isRead: true,
            },
          },
        },
        include: {
          messages: this.messageWindow(messageLimit),
        },
      });
    } else if (conversation.unreadByUser > 0) {
      await this.prisma.chatConversation.update({
        where: { id: conversation.id },
        data: { unreadByUser: 0 },
      });
    }

    return {
      conversationId: conversation.id,
      shop: {
        id: shop.id,
        name: shop.name,
        slug: shop.slug,
        addressLine: shop.addressLine,
        district: shop.district,
        openingHours: shop.openingHours,
        coverImageUrl: shop.coverImageUrl,
        wifiPassword: shop.wifiPassword,
        hasCarParking: shop.hasCarParking,
        primaryStyleCode: shop.tags?.[0]?.tag?.code ?? 'SPECIALTY',
      },
      messages: this.chronological(conversation.messages, messageLimit),
    };
  }

  // Newest `messageLimit` messages when a limit is given; otherwise the full history.
  private messageWindow(messageLimit?: number) {
    return messageLimit
      ? { orderBy: { createdAt: 'desc' as const }, take: messageLimit }
      : { orderBy: { createdAt: 'asc' as const } };
  }

  private chronological<T>(messages: T[], messageLimit?: number): T[] {
    return messageLimit ? [...messages].reverse() : messages;
  }

  private autoAssistantLabel(shopName: string): string {
    return `${shopName} (Trợ lý tự động)`;
  }

  // Same side effect as getOrCreateConversation (greeting on first contact) without loading the message history.
  private async ensureConversationId(
    userId: string,
    shop: Parameters<ChatService['buildInitialShopGreeting']>[0] & {
      id: string;
    },
  ): Promise<string> {
    const existing = await this.prisma.chatConversation.findUnique({
      where: { uq_chat_user_shop: { userId, shopId: shop.id } },
      select: { id: true },
    });
    if (existing) {
      return existing.id;
    }

    const greeting = this.buildInitialShopGreeting(shop);
    const created = await this.prisma.chatConversation.create({
      data: {
        userId,
        shopId: shop.id,
        lastMessageText: greeting,
        lastMessageAt: new Date(),
        messages: {
          create: {
            senderRole: 'AUTO_ASSISTANT',
            authorLabel: this.autoAssistantLabel(shop.name),
            content: greeting,
            isRead: true,
          },
        },
      },
      select: { id: true },
    });
    return created.id;
  }

  async sendDirectMessage(
    userId: string,
    shopIdOrSlug: string,
    dto: SendDirectMessageDto,
  ) {
    const shop = await this.resolveShopByIdOrSlug(shopIdOrSlug);
    const conversationId = await this.ensureConversationId(userId, shop);

    const userContent = dto.content.trim();
    // A shop with a real owner waits for the owner's reply; only unclaimed shops get the rule-based auto reply.
    const autoReplyText = shop.ownerId
      ? null
      : this.buildSmartOwnerReply(userContent, shop);

    const result = await this.prisma.$transaction(async (tx) => {
      const userMessage = await tx.chatMessage.create({
        data: {
          conversationId,
          senderId: userId,
          senderRole: 'USER',
          authorLabel: 'Bạn',
          content: userContent,
          isRead: true,
        },
      });

      const ownerReply = autoReplyText
        ? await tx.chatMessage.create({
            data: {
              conversationId,
              senderRole: 'AUTO_ASSISTANT',
              authorLabel: this.autoAssistantLabel(shop.name),
              content: autoReplyText,
              isRead: true,
            },
          })
        : null;

      await tx.chatConversation.update({
        where: { id: conversationId },
        data: {
          lastMessageText: autoReplyText ?? userContent,
          lastMessageAt: new Date(),
          unreadByUser: 0,
          ...(shop.ownerId && { unreadByOwner: { increment: 1 } }),
        },
      });

      return {
        conversationId,
        userMessage,
        ownerReply,
      };
    });

    if (shop.ownerId) {
      await this.notifications.notify([shop.ownerId], {
        type: 'CHAT_MESSAGE',
        title: `Tin nhắn mới tại ${shop.name}`,
        body: userContent,
        data: { conversationId, shopId: shop.id },
      });
    }
    return result;
  }

  async getOwnerInboxConversations(ownerId: string, messageLimit?: number) {
    const ownedShops = await this.prisma.coffeeShop.findMany({
      where: { ownerId },
      select: { id: true, name: true, slug: true, district: true },
    });

    const shopIds = ownedShops.map((s) => s.id);
    if (shopIds.length === 0) {
      return { count: 0, items: [] };
    }

    const conversations = await this.prisma.chatConversation.findMany({
      where: { shopId: { in: shopIds } },
      include: {
        // Name only: a customer's email is personal data the shop owner doesn't need.
        user: { select: { id: true, fullName: true } },
        shop: { select: { id: true, name: true, slug: true, district: true } },
        messages: this.messageWindow(messageLimit),
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    return {
      count: conversations.length,
      items: conversations.map((c) => ({
        conversationId: c.id,
        customerName: c.user?.fullName || 'Khách hàng Gu Hà Nội',
        shopId: c.shop.id,
        shopName: c.shop.name,
        shopSlug: c.shop.slug,
        lastMessageText: c.lastMessageText,
        lastMessageAt: c.lastMessageAt,
        unreadByShop: c.unreadByOwner,
        messages: this.chronological(c.messages, messageLimit),
      })),
    };
  }

  private async findConversationForOwner(
    ownerId: string,
    ownerRole: UserRole,
    conversationId: string,
  ) {
    const conversation = await this.prisma.chatConversation.findUnique({
      where: { id: conversationId },
      include: {
        shop: { select: { id: true, name: true, slug: true, ownerId: true } },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy hội thoại.');
    }

    if (ownerRole !== UserRole.ADMIN && conversation.shop.ownerId !== ownerId) {
      throw new ForbiddenException(
        'Bạn không phải chủ sở hữu của quán trong hội thoại này.',
      );
    }
    return conversation;
  }

  async markReadByOwner(
    ownerId: string,
    ownerRole: UserRole,
    conversationId: string,
  ) {
    await this.findConversationForOwner(ownerId, ownerRole, conversationId);
    await this.prisma.chatConversation.update({
      where: { id: conversationId },
      data: { unreadByOwner: 0 },
    });
    return { conversationId, unreadByShop: 0 };
  }

  async replyAsShopOwner(
    ownerId: string,
    ownerRole: UserRole,
    conversationId: string,
    dto: SendDirectMessageDto,
  ) {
    const conversation = await this.findConversationForOwner(
      ownerId,
      ownerRole,
      conversationId,
    );

    const content = dto.content.trim();
    const [message] = await this.prisma.$transaction([
      this.prisma.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderId: ownerId,
          senderRole: 'SHOP_OWNER',
          authorLabel: `${conversation.shop.name} (Chủ quán)`,
          content,
          isRead: true,
        },
      }),
      this.prisma.chatConversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageText: content,
          lastMessageAt: new Date(),
          unreadByOwner: 0,
          unreadByUser: { increment: 1 },
        },
      }),
    ]);

    await this.notifications.notify([conversation.userId], {
      type: 'CHAT_MESSAGE',
      title: `${conversation.shop.name} đã trả lời bạn`,
      body: content,
      data: {
        conversationId: conversation.id,
        shopId: conversation.shop.id,
        shopSlug: conversation.shop.slug,
      },
    });

    return {
      conversationId: conversation.id,
      message,
    };
  }
}
