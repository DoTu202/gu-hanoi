import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { CompositeNavigationProp, NavigatorScreenParams } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

export type ShopDetailParams = { slug: string; shopId?: string };

export type UserTabParamList = {
  UserHome: undefined;
  UserMap:
    | { focusShopId?: string; focusLat?: number; focusLng?: number }
    | undefined;
  UserChat:
    | {
        initialSubTab?: "AI" | "DIRECT";
        targetShopId?: string;
        targetShopSlug?: string;
        targetShopName?: string;
      }
    | undefined;
  UserSaved: undefined;
  UserProfile: undefined;
};

export type OwnerTabParamList = {
  OwnerDashboardTab: undefined;
  OwnerSubmitTab: { initialSubTab?: "FORM" | "HISTORY" } | undefined;
  OwnerInboxTab: undefined;
  OwnerAccountTab: undefined;
};

export type AdminTabParamList = {
  AdminModerationTab: undefined;
  AdminCatalogTab: undefined;
  AdminCommunityTab: undefined;
  AdminMapPreviewTab: UserTabParamList["UserMap"];
};

export type RootStackParamList = {
  Auth: undefined;
  ForgotPassword: { email?: string } | undefined;
  VerifyEmail: { email: string };
  UserTabs: NavigatorScreenParams<UserTabParamList> | undefined;
  OwnerTabs: NavigatorScreenParams<OwnerTabParamList> | undefined;
  AdminTabs: NavigatorScreenParams<AdminTabParamList> | undefined;
  ShopDetail: ShopDetailParams;
  MyReviews: undefined;
  NotificationCenter: undefined;
};

export type RootStackNavigation = NativeStackNavigationProp<RootStackParamList>;

/** Navigation prop cho màn trong tab USER: điều hướng được cả tab anh em lẫn stack gốc. */
export type UserTabNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<UserTabParamList>,
  RootStackNavigation
>;
