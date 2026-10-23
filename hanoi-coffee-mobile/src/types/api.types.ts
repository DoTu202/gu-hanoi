export type UserRole = "USER" | "SHOP_OWNER" | "ADMIN";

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
  };
}
