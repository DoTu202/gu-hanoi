import { NavigatorScreenParams } from "@react-navigation/native";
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
  OwnerSubmitTab: undefined;
  OwnerInboxTab: undefined;
};

export type AdminTabParamList = {
  AdminModerationTab: undefined;
  AdminCatalogTab: undefined;
  AdminMapPreviewTab: UserTabParamList["UserMap"];
};

export type RootStackParamList = {
  Auth: undefined;
  UserTabs: NavigatorScreenParams<UserTabParamList> | undefined;
  OwnerTabs: NavigatorScreenParams<OwnerTabParamList> | undefined;
  AdminTabs: NavigatorScreenParams<AdminTabParamList> | undefined;
  ShopDetail: ShopDetailParams;
};

export type RootStackNavigation = NativeStackNavigationProp<RootStackParamList>;
