// Ảnh quán trong dữ liệu mẫu cũ là link Instagram có chữ ký: đã hết hạn (403) và không phải
// ảnh của mình. Coi chúng như chưa có ảnh để `ShopPhoto` hiện ảnh thay thế.
const UNUSABLE_HOST = /(^|\.)(fbcdn\.net|cdninstagram\.com|instagram\.com)$/i;

/** Link ảnh quán dùng được, hoặc `null` (không có, sai định dạng, hay link Instagram cũ). */
export function usableShopImage(url?: string | null): string | null {
  const host = url ? /^https?:\/\/([^/?#:]+)/i.exec(url)?.[1] : undefined;
  if (!host || UNUSABLE_HOST.test(host)) return null;
  return url as string;
}

/** Ảnh gallery dùng được (ảnh bìa ở cuối nếu gallery chưa có), không trùng. */
export function getShopGalleryImages(
  galleryImages?: string[] | null,
  coverImageUrl?: string | null,
): string[] {
  const candidates = [...(galleryImages ?? []), coverImageUrl];
  const usable = candidates.map(usableShopImage).filter((url): url is string => url !== null);
  return [...new Set(usable)];
}
