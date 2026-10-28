// Wi-Fi passwords are shown to signed-in users only. Public routes (nearby,
// shop detail, the AI assistant) pass their results through this when there
// is no user. Cached results keep the password, so strip after the cache.
export function hideWifiPassword<T extends { wifiPassword?: string | null }>(
  shop: T,
): T {
  return { ...shop, wifiPassword: null };
}
