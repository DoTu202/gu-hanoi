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

export interface ShopMenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  description?: string | null;
  isMustTry: boolean;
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

export interface UpdateShopInfoPayload {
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
  customerEmail?: string;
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
  avatarUrl?: string;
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
  | "REVIEW_HIDDEN";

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
  totals: {
    views: number;
    detailReads: number;
    directions: number;
    shares: number;
    newBookmarks: number;
  };
  activeBookmarks: number;
  /** Đủ N ngày theo giờ Hà Nội (YYYY-MM-DD), cũ nhất trước; ngày trống = 0. */
  daily: Array<{ date: string; views: number; detailReads: number; directions: number }>;
  reviews: {
    count: number;
    avgDrink: number | null;
    avgService: number | null;
    avgSpace: number | null;
  };
  chats: { newConversations: number; customerMessages: number };
  score: { overallExperienceScore: number; totalReviewsCount: number };
}
