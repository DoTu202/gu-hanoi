// Codes for the owner-edited shop profile. The mobile app keeps the Vietnamese
// labels (src/theme/shopProfile.ts); keep both lists in sync.

export const BREW_METHODS = [
  'ESPRESSO',
  'POUR_OVER',
  'COLD_BREW',
  'PHIN',
  'AEROPRESS',
  'SIPHON',
  'MOKA_POT',
  'FRENCH_PRESS',
] as const;

export const SHOP_STRENGTHS = [
  'SPECIALTY_BEANS',
  'SIGNATURE_DRINKS',
  'ROASTS_IN_HOUSE',
  'WORK_FRIENDLY',
  'QUIET_SPACE',
  'FAST_WIFI',
  'MANY_OUTLETS',
  'COMFY_SEATING',
  'BEAUTIFUL_SPACE',
  'PASTRY_FOOD',
  'OPEN_LATE',
  'FRIENDLY_SERVICE',
] as const;

export const MAX_SHOP_STRENGTHS = 3;
export const MAX_STYLE_TAGS = 3;
const MIN_GALLERY_IMAGES = 3;
const MIN_MENU_ITEMS = 3;

// What the owner dashboard nudges them to fill in. Amenity fields aren't here:
// they always hold a value (seed defaults), so "missing" can't be told apart.
export const PROFILE_ITEMS = [
  'COVER_IMAGE',
  'GALLERY',
  'STYLE_TAGS',
  'STRENGTHS',
  'BREW_METHODS',
  'BEAN_ORIGIN',
  'MENU',
] as const;
export type ProfileItem = (typeof PROFILE_ITEMS)[number];

export interface ProfileCompleteness {
  percent: number;
  missing: ProfileItem[];
}

export function profileCompleteness(shop: {
  coverImageUrl: string | null;
  galleryImages: string[];
  strengths: string[];
  brewMethods: string[];
  beanOriginNote: string | null;
  tags?: unknown[];
  menuItems?: unknown[];
}): ProfileCompleteness {
  const done: Record<ProfileItem, boolean> = {
    COVER_IMAGE: !!shop.coverImageUrl,
    GALLERY: shop.galleryImages.length >= MIN_GALLERY_IMAGES,
    STYLE_TAGS: (shop.tags?.length ?? 0) > 0,
    STRENGTHS: shop.strengths.length === MAX_SHOP_STRENGTHS,
    BREW_METHODS: shop.brewMethods.length > 0,
    BEAN_ORIGIN: !!shop.beanOriginNote?.trim(),
    MENU: (shop.menuItems?.length ?? 0) >= MIN_MENU_ITEMS,
  };
  const missing = PROFILE_ITEMS.filter((item) => !done[item]);
  return {
    percent: Math.round(
      ((PROFILE_ITEMS.length - missing.length) / PROFILE_ITEMS.length) * 100,
    ),
    missing,
  };
}

/** Owned-shop responses carry their completeness, so the app shows it in place. */
export function withProfileCompleteness<
  T extends Parameters<typeof profileCompleteness>[0],
>(shop: T): T & { profileCompleteness: ProfileCompleteness } {
  return { ...shop, profileCompleteness: profileCompleteness(shop) };
}
