/**
 * Pure formatting and calculation utilities.
 * Keeping these outside React components ensures purity, referential stability, and easy unit testing.
 */

export function slugifyVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildUniqueShopSlug(name: string, district: string): string {
  const baseName = slugifyVietnamese(name);
  const baseDist = slugifyVietnamese(district);
  const suffix = Date.now().toString().slice(-4);
  return `${baseName}-${baseDist}-${suffix}`;
}

/**
 * Compute the weighted @bemycoffee.hn overall experience score:
 * 45% Drink Quality + 35% Service + 20% Space & Ambience
 */
export function computeWeightedEditorialScore(
  drinkScore: number | string,
  serviceScore: number | string,
  spaceScore: number | string
): string {
  const d = Number(drinkScore) || 0;
  const s = Number(serviceScore) || 0;
  const sp = Number(spaceScore) || 0;
  return (d * 0.45 + s * 0.35 + sp * 0.2).toFixed(1);
}

export function formatShortPriceRange(
  priceMin?: number | null,
  priceMax?: number | null
): string {
  const minK = Math.round((Number(priceMin) || 40000) / 1000);
  const maxK = Math.round((Number(priceMax) || 75000) / 1000);
  return `${minK}k – ${maxK}k`;
}

export function formatCurrencyVnd(amount?: number | null): string {
  if (!amount) return "Best-seller";
  return `${Number(amount).toLocaleString("vi-VN")}đ`;
}

export function extractInitials(
  fullName?: string | null,
  fallback: string = "GH"
): string {
  if (!fullName || !fullName.trim()) return fallback;
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

/** Giờ:phút của tin nhắn; trả về nguyên chuỗi nếu không phải ISO date hợp lệ. */
export function formatMessageTime(isoOrText?: string): string {
  if (!isoOrText) return "Vừa xong";
  const d = new Date(isoOrText);
  if (Number.isNaN(d.getTime())) return isoOrText;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** Ngày dạng dd/MM/yyyy (giờ máy); trả về chuỗi gốc nếu không parse được. */
export function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/** Quán đang trong thời gian Tạm nghỉ do chủ quán đặt (mốc `until` còn ở tương lai). */
export function isTemporarilyClosed(until?: string | null, now: number = Date.now()): boolean {
  if (!until) return false;
  const t = new Date(until).getTime();
  return !Number.isNaN(t) && t > now;
}

/** "14:30 28/10" theo giờ máy; dùng cho mốc mở lại sau Tạm nghỉ. */
export function formatHourAndDay(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${hh}:${min} ${dd}/${mm}`;
}
