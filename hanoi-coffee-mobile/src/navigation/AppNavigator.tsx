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
import { NotificationCenterScreen } from "../screens/NotificationCenterScreen";
import { UserRole } from "../types/api.types";
import { COLORS } from "../theme/theme";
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

// ADMIN Role Screens
import { AdminModerationScreen } from "../screens/admin/AdminModerationScreen";
import { AdminCatalogScreen } from "../screens/admin/AdminCatalogScreen";
import { AdminCommunityScreen } from "../screens/admin/AdminCommunityScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const UserTab = createBottomTabNavigator<UserTabParamList>();
const OwnerTab = createBottomTabNavigator<OwnerTabParamList>();
const AdminTab = createBottomTabNavigator<AdminTabParamList>();

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

// ============================================================================
// 1. BOTTOM TABS CHO VAI TRÒ USER (KHÁCH HÀNG)
// ============================================================================
function UserBottomTabs() {
  return (
    <UserTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: IoniconsName = "home-outline";
          if (route.name === "UserHome") {
            iconName = focused ? "home" : "home-outline";
          } else if (route.name === "UserMap") {
            iconName = focused ? "map" : "map-outline";
          } else if (route.name === "UserChat") {
            iconName = focused ? "chatbubbles" : "chatbubbles-outline";
          } else if (route.name === "UserSaved") {
            iconName = focused ? "heart" : "heart-outline";
          } else if (route.name === "UserProfile") {
            iconName = focused ? "person" : "person-outline";
          }
          return <Ionicons name={iconName} size={size ?? 22} color={color} />;
        },
      })}
    >
      <UserTab.Screen
        name="UserHome"
        component={HomeScreen}
        options={{ tabBarLabel: "Trang Chủ" }}
      />
      <UserTab.Screen
        name="UserMap"
        component={MapScreen}
        options={{ tabBarLabel: "Bản Đồ" }}
      />
      <UserTab.Screen
        name="UserChat"
        component={ChatScreen}
        options={{ tabBarLabel: "Chat & AI" }}
      />
      <UserTab.Screen
        name="UserSaved"
        component={SavedScreen}
        options={{ tabBarLabel: "Đã Lưu" }}
      />
      <UserTab.Screen
        name="UserProfile"
        component={ProfileScreen}
        options={{ tabBarLabel: "Hồ Sơ Gu" }}
      />
    </UserTab.Navigator>
  );
}

// ============================================================================
// 2. BOTTOM TABS CHO VAI TRÒ SHOP_OWNER (CHỦ QUÁN)
// ============================================================================
function OwnerBottomTabs() {
  return (
    <OwnerTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: IoniconsName = "storefront-outline";
          if (route.name === "OwnerDashboardTab") {
            iconName = focused ? "storefront" : "storefront-outline";
          } else if (route.name === "OwnerSubmitTab") {
            iconName = focused ? "add-circle" : "add-circle-outline";
          } else if (route.name === "OwnerInboxTab") {
            iconName = focused ? "chatbubbles" : "chatbubbles-outline";
          }
          return <Ionicons name={iconName} size={size ?? 22} color={color} />;
        },
      })}
    >
      <OwnerTab.Screen
        name="OwnerDashboardTab"
        component={OwnerDashboardScreen}
        options={{ tabBarLabel: "Quán Của Tôi" }}
      />
      <OwnerTab.Screen
        name="OwnerSubmitTab"
        component={OwnerSubmitShopScreen}
        options={{ tabBarLabel: "Đề Xuất Quán" }}
      />
      <OwnerTab.Screen
        name="OwnerInboxTab"
        component={OwnerInboxScreen}
        options={{ tabBarLabel: "CSKH & Hồ Sơ" }}
      />
    </OwnerTab.Navigator>
  );
}

// ============================================================================
// 3. BOTTOM TABS CHO VAI TRÒ ADMIN (QUẢN TRỊ VIÊN)
// ============================================================================
function AdminBottomTabs() {
  return (
    <AdminTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#FDE68A",
        tabBarInactiveTintColor: "#A89888",
        tabBarStyle: [
          styles.tabBar,
          { backgroundColor: COLORS.textMain, borderTopColor: "#3A281B" },
        ],
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: IoniconsName = "shield-checkmark-outline";
          if (route.name === "AdminModerationTab") {
            iconName = focused
              ? "shield-checkmark"
              : "shield-checkmark-outline";
          } else if (route.name === "AdminCatalogTab") {
            iconName = focused ? "layers" : "layers-outline";
          } else if (route.name === "AdminCommunityTab") {
            iconName = focused ? "people" : "people-outline";
          } else if (route.name === "AdminMapPreviewTab") {
            iconName = focused ? "map" : "map-outline";
          }
          return <Ionicons name={iconName} size={size ?? 22} color={color} />;
        },
      })}
    >
      <AdminTab.Screen
        name="AdminModerationTab"
        component={AdminModerationScreen}
        options={{ tabBarLabel: "Kiểm Duyệt" }}
      />
      <AdminTab.Screen
        name="AdminCatalogTab"
        component={AdminCatalogScreen}
        options={{ tabBarLabel: "95+ Quán" }}
      />
      <AdminTab.Screen
        name="AdminCommunityTab"
        component={AdminCommunityScreen}
        options={{ tabBarLabel: "Cộng Đồng" }}
      />
      <AdminTab.Screen
        name="AdminMapPreviewTab"
        component={MapScreen}
        options={{ tabBarLabel: "Bản Đồ Live" }}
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
    height: Platform.OS === "ios" ? 84 : 64,
    paddingTop: 6,
    paddingBottom: Platform.OS === "ios" ? 24 : 8,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
});
