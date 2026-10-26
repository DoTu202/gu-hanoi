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

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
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
}

export interface NearbyShopsResponse {
  count: number;
  center: {
    lat: number;
    lng: number;
    radiusMeters: number;
  };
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
  isVerifiedVisit: boolean;
  createdAt: string;
  user?: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
  };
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