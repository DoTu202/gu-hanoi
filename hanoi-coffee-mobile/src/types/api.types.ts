export type UserRole = "USER" | "SHOP_OWNER" | "ADMIN";

export type ShopStatus =
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "REJECTED"
  | "TEMPORARILY_CLOSED"
  | "ARCHIVED";

export type ModerationRequestType =
  | "NEW_SHOP_SUBMISSION"
  | "CLAIM_EXISTING_SHOP"
  | "UPDATE_SHOP_INFO";

export type ModerationStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "NEEDS_REVISION"
  | "CANCELLED";

export interface UserTasteProfile {
  userId?: string;
  preferredDistricts: string[];
  preferredStyles: string[];
  favoriteDrinks: string[];
  needsCarParking: boolean;
  needsWorkTable: boolean;
  needsPetFriendly: boolean;
  maxPricePreference: number;
}

/** Trang dữ liệu phân trang theo cursor của backend (`?limit=&cursor=`). */
export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  role: UserRole;
  businessName?: string | null;
  isVerifiedOwner?: boolean;
  tasteProfile?: UserTasteProfile | null;
  authProvider?: "LOCAL" | "GOOGLE" | "PHONE";
  /** `false` với tài khoản chỉ đăng nhập bằng Google: ẩn các ô mật khẩu. */
  hasPassword?: boolean;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: UserRole;
  };
  accessToken: string;
  refreshToken: string;
}

export interface NearbyShopItem {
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
  /** Chỉ có giá trị khi chủ quán đang bật Tạm nghỉ (khi đó `isOpenNow` luôn false). */
  temporarilyClosedUntil?: string | null;
  temporaryClosureNote?: string | null;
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
  /** Chỉ có khi gọi với `personalized=true`: điểm cộng theo Hồ sơ Gu. */
  personalizationBoost?: number;
}

export interface NearbyShopsResponse {
  count: number;
  center: {
    lat: number;
    lng: number;
    radiusMeters: number;
  };
  /** Chỉ có khi gọi với `personalized=true`; `false` nếu chưa đăng nhập. */
  personalized?: boolean;
  items: NearbyShopItem[];
}

export type MenuCategory = "SIGNATURE" | "COFFEE" | "MATCHA_TEA" | "PASTRY_BRUNCH" | "OTHER";

export interface ShopMenuItem {
  id: string;
  name: string;
  category: MenuCategory | string;
  price: number | null;
  description?: string | null;
  isMustTry: boolean;
  imageUrl?: string | null;
}

export interface MenuItemPayload {
  name: string;
  category: MenuCategory;
  price?: number | null;
  description?: string | null;
  isMustTry?: boolean;
  imageUrl?: string | null;
}

export interface ExperienceReviewItem {
  id: string;
  drinkRating: number;
  serviceRating: number;
  spaceRating: number;
  orderedItems: string[];
  visitPurpose?: string | null;
  reviewMarkdown: string;
  photos?: string[];
  isVerifiedVisit: boolean;
  status?: ReviewStatus;
  createdAt: string;
  /** Có giá trị khi tác giả đã sửa đánh giá. */
  updatedAt?: string | null;
  /** Phản hồi công khai của chủ quán (mỗi đánh giá tối đa một phản hồi). */
  ownerReply?: string | null;
  ownerReplyAt?: string | null;
  shopId?: string;
  userId?: string;
  user?: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
  };
}

export type ReviewStatus = "PUBLISHED" | "HIDDEN";

export interface MyReviewItem extends ExperienceReviewItem {
  status: ReviewStatus;
  shop: { id: string; name: string; slug: string; coverImageUrl?: string | null };
}

export interface ReviewMutationResponse {
  review: ExperienceReviewItem;
  updatedShopMetrics: { totalReviewsCount: number; overallExperienceScore: number };
}

export interface UpdateReviewPayload {
  photos?: string[];
  drinkRating?: number;
  serviceRating?: number;
  spaceRating?: number;
  reviewMarkdown?: string;
  visitPurpose?: string;
  orderedItems?: string[];
}

export interface ReportedReviewItem extends ExperienceReviewItem {
  status: ReviewStatus;
  shop: { id: string; name: string; slug: string };
  reports: Array<{
    id: string;
    reason: string;
    createdAt: string;
    reporter: { id: string; fullName: string };
  }>;
  _count: { reports: number };
}

export interface ShopDetailData {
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
  closedDays: string[];
  priceMin: number;
  priceMax: number;
  wifiPassword: string | null;
  wifiQuality: string;
  hasAc: boolean;
  hasCarParking: boolean;
  isPetFriendly: boolean;
  seatingComfort: string;
  powerOutlets: string;
  noiseLevel: string;
  parkingInfo?: string | null;
  hasPastryOrFood?: boolean;
  allowOutdoorSmoking?: boolean;
  isOpen247?: boolean;
  /** Hồ sơ do chủ quán điền; mảng rỗng khi chưa điền. */
  strengths?: string[];
  brewMethods?: string[];
  roastsInHouse?: boolean;
  beanOriginNote?: string | null;
  editorialDrinkScore: number;
  editorialServiceScore: number;
  editorialSpaceScore: number;
  communityDrinkAvg: number;
  communityServiceAvg: number;
  communitySpaceAvg: number;
  totalReviewsCount: number;
  overallExperienceScore: number;
  shortSummary: string;
  editorialMarkdown: string;
  ownerAnnouncementMarkdown?: string | null;
  sourceReferenceUrl?: string | null;
  coverImageUrl?: string | null;
  galleryImages?: string[];
  /** Hết hiệu lực khi đã qua thời điểm này; dùng `isTemporarilyClosed()` để kiểm tra. */
  temporarilyClosedUntil?: string | null;
  temporaryClosureNote?: string | null;
  menuItems: ShopMenuItem[];
  tags: {
    isPrimaryStyle: boolean;
    tag: {
      id: number;
      code: string;
      nameVi: string;
      markerColor: string;
    };
  }[];
  reviews: ExperienceReviewItem[];
}

export interface BookmarkedShopEntry {
  bookmarkId: string;
  savedAt: string;
  shop: {
    id: string;
    name: string;
    slug: string;
    addressLine: string;
    district: string;
    latitude: number;
    longitude: number;
    openingHours: string;
    priceMin: number;
    priceMax: number;
    overallExperienceScore: number;
    shortSummary: string;
    coverImageUrl?: string | null;
  };
}

export interface AiAssistantResponse {
  prompt: string;
  detectedCriteria: string[];
  totalMatched: number;
  replyText: string;
  shops: NearbyShopItem[];
}

export interface ChatShopSummary {
  id: string;
  name: string;
  slug: string;
  addressLine: string;
  district: string;
  openingHours: string;
  coverImageUrl?: string | null;
  hasCarParking?: boolean;
  wifiPassword?: string | null;
  primaryStyleCode?: string | null;
}

export interface ChatConversationItem {
  conversationId: string;
  lastMessageText?: string | null;
  lastMessageAt: string;
  unreadByUser: number;
  shop: ChatShopSummary;
}

export interface ChatMessageItem {
  id: string;
  conversationId: string;
  senderId?: string | null;
  senderRole: "USER" | "SHOP_OWNER" | "AUTO_ASSISTANT";
  authorLabel: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface ChatConversationDetailResponse {
  conversationId: string;
  shop: ChatShopSummary;
  messages: ChatMessageItem[];
}

export interface OwnedShopItem {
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
  closedDays: string[];
  priceMin: number;
  priceMax: number;
  wifiPassword: string | null;
  parkingInfo?: string | null;
  hasCarParking: boolean;
  isPetFriendly: boolean;
  wifiQuality?: WifiQualityLevel;
  powerOutlets?: PowerOutletLevel;
  seatingComfort?: SeatingComfort;
  noiseLevel?: NoiseLevel;
  hasAc?: boolean;
  hasPastryOrFood?: boolean;
  allowOutdoorSmoking?: boolean;
  isOpen247?: boolean;
  strengths?: string[];
  brewMethods?: string[];
  roastsInHouse?: boolean;
  beanOriginNote?: string | null;
  /** Có trong `merchant/my-shops` và mọi phản hồi sửa quán của chủ quán. */
  profileCompleteness?: ProfileCompleteness;
  editorialDrinkScore: number;
  editorialServiceScore: number;
  editorialSpaceScore: number;
  overallExperienceScore: number;
  totalReviewsCount: number;
  shortSummary: string;
  editorialMarkdown: string;
  ownerAnnouncementMarkdown?: string | null;
  coverImageUrl?: string | null;
  galleryImages?: string[];
  temporarilyClosedUntil?: string | null;
  temporaryClosureNote?: string | null;
  status: ShopStatus;
  ownerId?: string | null;
  menuItems?: ShopMenuItem[];
  tags?: Array<{
    isPrimaryStyle?: boolean;
    tag: {
      id: number;
      code: string;
      nameVi: string;
      markerColor?: string;
    };
  }>;
  _count?: {
    reviews: number;
    interactions: number;
  };
}

/** Phiếu cập nhật gửi Admin duyệt: đổi tên, địa chỉ, vị trí (và các trường vận hành cũ). */
export interface UpdateShopInfoPayload {
  name?: string;
  addressLine?: string;
  district?: string;
  lat?: number;
  lng?: number;
  openTime?: string;
  closeTime?: string;
  closedDays?: string[];
  priceMin?: number;
  priceMax?: number;
  wifiPassword?: string;
  hasCarParking?: boolean;
  isPetFriendly?: boolean;
  parkingInfo?: string;
  ownerAnnouncementMarkdown?: string;
  signatureDrinks?: string[];
}

/** Sửa trực tiếp (không cần duyệt). `null` để xoá trống các trường tuỳ chọn. */
export interface OwnerQuickUpdatePayload {
  openTime?: string;
  closeTime?: string;
  closedDays?: string[];
  priceMin?: number;
  priceMax?: number;
  wifiPassword?: string | null;
  parkingInfo?: string | null;
  hasCarParking?: boolean;
  isPetFriendly?: boolean;
  ownerAnnouncementMarkdown?: string | null;
  coverImageUrl?: string | null;
  galleryImages?: string[];
  wifiQuality?: WifiQualityLevel;
  powerOutlets?: PowerOutletLevel;
  seatingComfort?: SeatingComfort;
  noiseLevel?: NoiseLevel;
  hasAc?: boolean;
  hasPastryOrFood?: boolean;
  allowOutdoorSmoking?: boolean;
  isOpen247?: boolean;
  /** Mã trong `BREW_METHOD_META` (theme/shopProfile.ts). */
  brewMethods?: string[];
  roastsInHouse?: boolean;
  beanOriginNote?: string | null;
  /** Tối đa 3 mã trong `STRENGTH_META`, theo thứ tự hiển thị. */
  strengths?: string[];
  /** 1–3 mã phong cách; mã đầu là phong cách chính (màu ghim trên bản đồ). */
  tagCodes?: string[];
}

export type WifiQualityLevel = "GOOD" | "MEDIUM" | "POOR" | "NONE";
export type PowerOutletLevel = "MANY" | "MEDIUM" | "FEW" | "NONE";
export type NoiseLevel = "QUIET" | "MODERATE" | "LIVELY";
export type SeatingComfort =
  | "HIGH_TABLE_WORK"
  | "ERGONOMIC_SOFA_AND_DESK"
  | "ERGONOMIC_MIXED"
  | "HIGH_TABLE_AND_ATTIC"
  | "BALCONY_AND_INDOOR"
  | "BAR_AND_GARDEN"
  | "BAR_AND_COMPACT"
  | "COMPACT_COZY"
  | "LOW_CHILL_CHAIR";

/** Mục hồ sơ quán còn thiếu (khớp `PROFILE_ITEMS` ở backend). */
export type ProfileItem =
  | "COVER_IMAGE"
  | "GALLERY"
  | "STYLE_TAGS"
  | "STRENGTHS"
  | "BREW_METHODS"
  | "BEAN_ORIGIN"
  | "MENU";

export interface ProfileCompleteness {
  percent: number;
  missing: ProfileItem[];
}

export interface OwnerReviewsPage extends CursorPage<ExperienceReviewItem> {
  /** Tổng số đánh giá đang hiển thị mà chủ quán chưa phản hồi. */
  unrepliedCount: number;
}

export interface SubmitNewShopPayload {
  name: string;
  slug: string;
  addressLine: string;
  district: string;
  lat: number;
  lng: number;
  openTime: string;
  closeTime: string;
  priceMin: number;
  priceMax: number;
  wifiPassword?: string;
  hasCarParking?: boolean;
  isPetFriendly?: boolean;
  shortSummary: string;
  signatureDrinks?: string[];
  tagCodes?: string[];
  parkingInfo?: string;
  coverImageUrl?: string;
  proofImages?: string[];
}

export interface ModerationRequestItem {
  id: string;
  requestType: ModerationRequestType;
  status: ModerationStatus;
  submittedPayload: Record<string, any>;
  adminQualityNotes?: string | null;
  rejectionOrRevisionReason?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  targetShopId?: string | null;
  targetShop?: {
    id: string;
    name: string;
    slug?: string;
    district?: string;
    addressLine?: string;
    /** Toạ độ hiện tại (có trong hàng đợi Admin) để so với vị trí mới đề xuất. */
    latitude?: number;
    longitude?: number;
    status?: ShopStatus;
  } | null;
  requester?: {
    id: string;
    email: string;
    fullName: string;
    businessName?: string | null;
    socialOrLicenseUrl?: string | null;
    role?: UserRole;
  } | null;
}

export interface ApproveModerationPayload {
  drinkScore?: number;
  serviceScore?: number;
  spaceScore?: number;
  editorialMarkdown?: string;
  adminNotes?: string;
}

export interface RejectModerationPayload {
  rejectionReason: string;
}

export interface AdminDirectCreateShopPayload extends SubmitNewShopPayload {
  drinkScore: number;
  serviceScore: number;
  spaceScore: number;
  editorialMarkdown: string;
}

export interface AdminCatalogShopItem {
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
  editorialDrinkScore: number;
  editorialServiceScore: number;
  editorialSpaceScore: number;
  overallExperienceScore: number;
  shortSummary: string;
  coverImageUrl?: string | null;
  status: ShopStatus;
  ownerId?: string | null;
  owner?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  tags?: Array<{
    isPrimaryStyle?: boolean;
    tag: {
      id: number;
      code: string;
      nameVi: string;
      markerColor?: string;
    };
  }>;
  menuItems?: ShopMenuItem[];
}

export interface OwnerInboxConversationItem {
  conversationId: string;
  customerName: string;
  shopId: string;
  shopName: string;
  shopSlug: string;
  lastMessageText?: string | null;
  lastMessageAt: string;
  unreadByShop: number;
  messages: ChatMessageItem[];
}
export interface ModerationAuditLogItem {
  id: string;
  requestId: string;
  previousStatus?: ModerationStatus | null;
  newStatus: ModerationStatus;
  comment?: string | null;
  createdAt: string;
  actor: { id: string; fullName: string; role: UserRole };
}

export type AccountStatusFilter = "ACTIVE" | "INACTIVE" | "DELETED";

export interface AdminUserItem {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  role: UserRole;
  authProvider: string;
  isActive: boolean;
  isVerifiedOwner: boolean;
  businessName?: string | null;
  createdAt: string;
  deletedAt?: string | null;
  _count: { ownedShops: number; reviews: number };
}

export interface UpdateProfilePayload {
  fullName?: string;
  /** `null` = xoá ảnh đại diện. */
  avatarUrl?: string | null;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
  accessToken: string;
  refreshToken: string;
}

export type NotificationType =
  | "MODERATION_NEW_REQUEST"
  | "MODERATION_DECISION"
  | "CHAT_MESSAGE"
  | "REVIEW_HIDDEN"
  | "REVIEW_OWNER_REPLY"
  | "SHOP_TEMPORARILY_CLOSED";

/** `data` chứa id để mở đúng màn hình (requestId, conversationId, shopId, shopSlug, reviewId…). */
export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, string>;
  readAt?: string | null;
  createdAt: string;
}

export type InsightsRange = "7d" | "30d";

export interface ShopInsights {
  shopId: string;
  shopName: string;
  range: InsightsRange;
  from: string;
  totals: InsightsTotals;
  /** Cùng chỉ số cho kỳ liền trước có cùng độ dài, để so sánh tăng/giảm. */
  previousTotals: InsightsTotals;
  activeBookmarks: number;
  /** Đủ N ngày theo giờ Hà Nội (YYYY-MM-DD), cũ nhất trước; ngày trống = 0. */
  daily: Array<{ date: string; views: number; detailReads: number; directions: number }>;
  reviews: {
    count: number;
    avgDrink: number | null;
    avgService: number | null;
    avgSpace: number | null;
    previousCount: number;
    /** Mọi đánh giá đang hiển thị chưa được phản hồi (không giới hạn theo kỳ). */
    unrepliedCount: number;
  };
  chats: { newConversations: number; customerMessages: number };
  score: { overallExperienceScore: number; totalReviewsCount: number };
  /** Hạng theo điểm tổng trong các quán đang hiển thị cùng quận; null nếu quán chưa hiển thị. */
  districtRank: { district: string; rank: number; total: number } | null;
}

export interface InsightsTotals {
  views: number;
  detailReads: number;
  directions: number;
  shares: number;
  newBookmarks: number;
}
