import React, { ComponentProps, useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { queryKeys } from "../api/queryClient";
import { navigationRef } from "./navigationRef";
import { openNotificationTarget } from "../notifications/notificationRouting";
import { usePendingModerationCount } from "../hooks/useAdminModeration";
import { NotificationCenterScreen } from "../screens/NotificationCenterScreen";
import { UserRole } from "../types/api.types";
import { COLORS, FONTS, RADIUS } from "../theme/theme";
import {
  AdminTabParamList,
  OwnerTabParamList,
  RootStackParamList,
  UserTabParamList,
} from "./types";

// Auth Screen
import { AuthScreen } from "../screens/auth/AuthScreen";

// USER Role Screens
import { HomeScreen } from "../screens/user/HomeScreen";
import { MapScreen } from "../screens/user/MapScreen";
import { ChatScreen } from "../screens/user/ChatScreen";
import { SavedScreen } from "../screens/user/SavedScreen";
import { ProfileScreen } from "../screens/user/ProfileScreen";
import { ShopDetailScreen } from "../screens/user/ShopDetailScreen";
import { MyReviewsScreen } from "../screens/user/MyReviewsScreen";

// SHOP_OWNER Role Screens
import { OwnerDashboardScreen } from "../screens/owner/OwnerDashboardScreen";
import { OwnerSubmitShopScreen } from "../screens/owner/OwnerSubmitShopScreen";
import { OwnerInboxScreen } from "../screens/owner/OwnerInboxScreen";
import { OwnerAccountScreen } from "../screens/owner/OwnerAccountScreen";

// ADMIN Role Screens
import { AdminModerationScreen } from "../screens/admin/AdminModerationScreen";
import { AdminCatalogScreen } from "../screens/admin/AdminCatalogScreen";
import { AdminCommunityScreen } from "../screens/admin/AdminCommunityScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const UserTab = createBottomTabNavigator<UserTabParamList>();
const OwnerTab = createBottomTabNavigator<OwnerTabParamList>();
const AdminTab = createBottomTabNavigator<AdminTabParamList>();

type IoniconsName = ComponentProps<typeof Ionicons>["name"];
/** Icon [khi không chọn, khi đang chọn] cho từng tab. */
type TabIcons = Record<string, [IoniconsName, IoniconsName]>;

/**
 * Tuỳ chọn tab dùng chung cho cả 3 vai trò: nền sáng, tab đang chọn có icon trong
 * "viên thuốc" màu cam nhạt và nhãn cam đậm.
 */
function tabScreenOptions(icons: TabIcons) {
  return ({ route }: { route: { name: string } }) => ({
    headerShown: false,
    tabBarActiveTintColor: COLORS.accent,
    tabBarInactiveTintColor: COLORS.textMuted,
    tabBarStyle: styles.tabBar,
    tabBarLabelStyle: styles.tabLabel,
    tabBarIcon: ({ focused, color }: { focused: boolean; color: string }) => {
      const [idle, active] = icons[route.name] ?? ["ellipse-outline", "ellipse"];
      return (
        <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
          <Ionicons name={focused ? active : idle} size={21} color={color} />
        </View>
      );
    },
  });
}

// ============================================================================
// 1. BOTTOM TABS CHO VAI TRÒ USER (KHÁCH HÀNG)
// ============================================================================
const USER_TAB_ICONS: TabIcons = {
  UserHome: ["home-outline", "home"],
  UserMap: ["map-outline", "map"],
  UserChat: ["chatbubbles-outline", "chatbubbles"],
  UserSaved: ["heart-outline", "heart"],
  UserProfile: ["person-outline", "person"],
};

function UserBottomTabs() {
  return (
    <UserTab.Navigator screenOptions={tabScreenOptions(USER_TAB_ICONS)}>
      <UserTab.Screen name="UserHome" component={HomeScreen} options={{ tabBarLabel: "Trang chủ" }} />
      <UserTab.Screen name="UserMap" component={MapScreen} options={{ tabBarLabel: "Bản đồ" }} />
      <UserTab.Screen name="UserChat" component={ChatScreen} options={{ tabBarLabel: "Trò chuyện" }} />
      <UserTab.Screen name="UserSaved" component={SavedScreen} options={{ tabBarLabel: "Đã lưu" }} />
      <UserTab.Screen name="UserProfile" component={ProfileScreen} options={{ tabBarLabel: "Tôi" }} />
    </UserTab.Navigator>
  );
}

// ============================================================================
// 2. BOTTOM TABS CHO VAI TRÒ SHOP_OWNER (CHỦ QUÁN)
// ============================================================================
const OWNER_TAB_ICONS: TabIcons = {
  OwnerDashboardTab: ["storefront-outline", "storefront"],
  OwnerSubmitTab: ["add-circle-outline", "add-circle"],
  OwnerInboxTab: ["chatbubbles-outline", "chatbubbles"],
  OwnerAccountTab: ["person-outline", "person"],
};

function OwnerBottomTabs() {
  return (
    <OwnerTab.Navigator screenOptions={tabScreenOptions(OWNER_TAB_ICONS)}>
      <OwnerTab.Screen
        name="OwnerDashboardTab"
        component={OwnerDashboardScreen}
        options={{ tabBarLabel: "Quán của tôi" }}
      />
      <OwnerTab.Screen
        name="OwnerSubmitTab"
        component={OwnerSubmitShopScreen}
        options={{ tabBarLabel: "Đề xuất" }}
      />
      <OwnerTab.Screen
        name="OwnerInboxTab"
        component={OwnerInboxScreen}
        options={{ tabBarLabel: "Tin nhắn" }}
      />
      <OwnerTab.Screen
        name="OwnerAccountTab"
        component={OwnerAccountScreen}
        options={{ tabBarLabel: "Tài khoản" }}
      />
    </OwnerTab.Navigator>
  );
}

// ============================================================================
// 3. BOTTOM TABS CHO VAI TRÒ ADMIN (QUẢN TRỊ VIÊN)
// ============================================================================
const ADMIN_TAB_ICONS: TabIcons = {
  AdminModerationTab: ["shield-checkmark-outline", "shield-checkmark"],
  AdminCatalogTab: ["layers-outline", "layers"],
  AdminCommunityTab: ["people-outline", "people"],
  AdminMapPreviewTab: ["map-outline", "map"],
};

function AdminBottomTabs() {
  const pendingCount = usePendingModerationCount();
  return (
    <AdminTab.Navigator screenOptions={tabScreenOptions(ADMIN_TAB_ICONS)}>
      <AdminTab.Screen
        name="AdminModerationTab"
        component={AdminModerationScreen}
        options={{
          tabBarLabel: "Kiểm duyệt",
          tabBarBadge: pendingCount > 0 ? pendingCount : undefined,
          tabBarBadgeStyle: styles.tabBadge,
        }}
      />
      <AdminTab.Screen
        name="AdminCatalogTab"
        component={AdminCatalogScreen}
        options={{ tabBarLabel: "Danh mục" }}
      />
      <AdminTab.Screen
        name="AdminCommunityTab"
        component={AdminCommunityScreen}
        options={{ tabBarLabel: "Cộng đồng" }}
      />
      <AdminTab.Screen
        name="AdminMapPreviewTab"
        component={MapScreen}
        options={{ tabBarLabel: "Bản đồ" }}
      />
    </AdminTab.Navigator>
  );
}

// ============================================================================
// ROOT NAVIGATOR ĐIỀU PHỐI THEO TRẠNG THÁI ĐĂNG NHẬP & ROLE
// ============================================================================
/**
 * Push notification: làm mới badge khi có thông báo lúc app đang mở, và mở đúng màn hình khi
 * người dùng bấm vào thông báo (kể cả khi app được mở từ trạng thái tắt hẳn).
 */
function useNotificationNavigation(role: UserRole | undefined) {
  const client = useQueryClient();
  const lastResponse = Notifications.useLastNotificationResponse();
  const handledIds = useRef(new Set<string>());

  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(() => {
      void client.invalidateQueries({ queryKey: queryKeys.notifications.all });
    });
    return () => subscription.remove();
  }, [client]);

  useEffect(() => {
    if (!lastResponse || !role) return;
    if (lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const id = lastResponse.notification.request.identifier;
    if (handledIds.current.has(id)) return;
    handledIds.current.add(id);
    void client.invalidateQueries({ queryKey: queryKeys.notifications.all });
    openNotificationTarget(
      lastResponse.notification.request.content.data as Record<string, unknown>,
      role
    );
  }, [lastResponse, role, client]);
}

export const AppNavigator: React.FC = () => {
  const { user, isLoadingAuth } = useAuth();
  useNotificationNavigation(user?.role);

  if (isLoadingAuth) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Auth" component={AuthScreen} />
        ) : user.role === "ADMIN" ? (
          <>
            <Stack.Screen name="AdminTabs" component={AdminBottomTabs} />
            <Stack.Screen name="ShopDetail" component={ShopDetailScreen} />
            <Stack.Screen name="NotificationCenter" component={NotificationCenterScreen} />
          </>
        ) : user.role === "SHOP_OWNER" ? (
          <>
            <Stack.Screen name="OwnerTabs" component={OwnerBottomTabs} />
            <Stack.Screen name="ShopDetail" component={ShopDetailScreen} />
            <Stack.Screen name="NotificationCenter" component={NotificationCenterScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="UserTabs" component={UserBottomTabs} />
            <Stack.Screen name="ShopDetail" component={ShopDetailScreen} />
            <Stack.Screen name="MyReviews" component={MyReviewsScreen} />
            <Stack.Screen name="NotificationCenter" component={NotificationCenterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  centerBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  tabBar: {
    height: Platform.OS === "ios" ? 86 : 68,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 26 : 10,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  // Tab bar không đi qua `ui/Text`, nên đặt thẳng font theo độ đậm.
  tabLabel: {
    fontSize: 11,
    fontFamily: FONTS.semibold,
    marginTop: 2,
  },
  tabIconPill: {
    width: 52,
    height: 28,
    borderRadius: RADIUS.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  tabIconPillActive: {
    backgroundColor: COLORS.brandSoft,
  },
  tabBadge: {
    backgroundColor: COLORS.danger,
    color: COLORS.white,
    fontSize: 10,
    fontFamily: FONTS.bold,
  },
});
