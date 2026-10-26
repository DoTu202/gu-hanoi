import { navigationRef } from "../navigation/navigationRef";
import { UserRole } from "../types/api.types";

/**
 * Mở màn hình phù hợp với một thông báo (từ hộp thư hoặc khi bấm push).
 * `data.type` do backend gắn vào mọi thông báo.
 */
export function openNotificationTarget(
  data: Record<string, unknown> | undefined,
  role: UserRole | undefined
): void {
  if (!navigationRef.isReady() || !role) return;
  const str = (key: string) => (typeof data?.[key] === "string" ? (data[key] as string) : undefined);

  switch (str("type")) {
    case "CHAT_MESSAGE":
      if (role === "USER") {
        navigationRef.navigate("UserTabs", {
          screen: "UserChat",
          params: {
            initialSubTab: "DIRECT",
            targetShopId: str("shopId"),
            targetShopSlug: str("shopSlug"),
          },
        });
      } else if (role === "SHOP_OWNER") {
        navigationRef.navigate("OwnerTabs", { screen: "OwnerInboxTab" });
      }
      return;
    case "MODERATION_DECISION":
      if (role === "SHOP_OWNER") {
        navigationRef.navigate("OwnerTabs", {
          screen: "OwnerSubmitTab",
          params: { initialSubTab: "HISTORY" },
        });
      }
      return;
    case "MODERATION_NEW_REQUEST":
      if (role === "ADMIN") {
        navigationRef.navigate("AdminTabs", { screen: "AdminModerationTab" });
      }
      return;
    case "REVIEW_HIDDEN":
      if (role === "USER") navigationRef.navigate("MyReviews");
      return;
    case "REVIEW_OWNER_REPLY":
    case "SHOP_TEMPORARILY_CLOSED": {
      const slug = str("slug");
      if (slug) {
        navigationRef.navigate("ShopDetail", { slug, shopId: str("shopId") });
      } else {
        navigationRef.navigate("NotificationCenter");
      }
      return;
    }
    default:
      navigationRef.navigate("NotificationCenter");
  }
}
