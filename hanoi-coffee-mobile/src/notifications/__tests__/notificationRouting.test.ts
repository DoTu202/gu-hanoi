import { navigationRef } from "../../navigation/navigationRef";
import { openNotificationTarget } from "../notificationRouting";

jest.mock("../../navigation/navigationRef", () => ({
  navigationRef: { isReady: jest.fn(() => true), navigate: jest.fn() },
}));

const navigate = navigationRef.navigate as jest.Mock;
const isReady = navigationRef.isReady as unknown as jest.Mock;

beforeEach(() => {
  navigate.mockClear();
  isReady.mockReturnValue(true);
});

describe("openNotificationTarget", () => {
  it("tin nhắn chat: người dùng mở đúng hội thoại với quán", () => {
    openNotificationTarget(
      { type: "CHAT_MESSAGE", shopId: "s1", shopSlug: "nomi" },
      "USER"
    );
    expect(navigate).toHaveBeenCalledWith("UserTabs", {
      screen: "UserChat",
      params: { initialSubTab: "DIRECT", targetShopId: "s1", targetShopSlug: "nomi" },
    });
  });

  it("tin nhắn chat: chủ quán mở hộp thư; Admin không điều hướng", () => {
    openNotificationTarget({ type: "CHAT_MESSAGE" }, "SHOP_OWNER");
    expect(navigate).toHaveBeenCalledWith("OwnerTabs", { screen: "OwnerInboxTab" });

    navigate.mockClear();
    openNotificationTarget({ type: "CHAT_MESSAGE" }, "ADMIN");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("kết quả duyệt đơn mở lịch sử đơn của chủ quán", () => {
    openNotificationTarget({ type: "MODERATION_DECISION", requestId: "r1" }, "SHOP_OWNER");
    expect(navigate).toHaveBeenCalledWith("OwnerTabs", {
      screen: "OwnerSubmitTab",
      params: { initialSubTab: "HISTORY" },
    });
  });

  it("đơn mới mở hàng chờ duyệt của Admin", () => {
    openNotificationTarget({ type: "MODERATION_NEW_REQUEST" }, "ADMIN");
    expect(navigate).toHaveBeenCalledWith("AdminTabs", { screen: "AdminModerationTab" });
  });

  it("đánh giá bị ẩn mở Đánh giá của tôi", () => {
    openNotificationTarget({ type: "REVIEW_HIDDEN" }, "USER");
    expect(navigate).toHaveBeenCalledWith("MyReviews");
  });

  it.each(["REVIEW_OWNER_REPLY", "SHOP_TEMPORARILY_CLOSED"])(
    "%s có slug thì mở trang quán, không có thì mở hộp thư",
    (type) => {
      openNotificationTarget({ type, slug: "nomi", shopId: "s1" }, "USER");
      expect(navigate).toHaveBeenLastCalledWith("ShopDetail", { slug: "nomi", shopId: "s1" });

      openNotificationTarget({ type }, "USER");
      expect(navigate).toHaveBeenLastCalledWith("NotificationCenter");
    }
  );

  it("loại lạ, data không phải chuỗi hoặc thiếu data thì mở hộp thư", () => {
    openNotificationTarget({ type: "SOMETHING_NEW" }, "USER");
    openNotificationTarget({ type: 42 }, "USER");
    openNotificationTarget(undefined, "USER");
    expect(navigate.mock.calls).toEqual([
      ["NotificationCenter"],
      ["NotificationCenter"],
      ["NotificationCenter"],
    ]);
  });

  it("chưa sẵn sàng điều hướng hoặc chưa đăng nhập thì bỏ qua", () => {
    openNotificationTarget({ type: "REVIEW_HIDDEN" }, undefined);
    isReady.mockReturnValue(false);
    openNotificationTarget({ type: "REVIEW_HIDDEN" }, "USER");
    expect(navigate).not.toHaveBeenCalled();
  });
});
