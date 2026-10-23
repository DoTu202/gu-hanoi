import React, { ComponentProps } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { COLORS } from "../theme/theme";

import { AuthScreen } from "../screens/auth/AuthScreen";
import { HomeScreen } from "../screens/user/HomeScreen";
import { MapScreen } from "../screens/user/MapScreen";
import { ChatScreen } from "../screens/user/ChatScreen";
import { SavedScreen } from "../screens/user/SavedScreen";
import { ProfileScreen } from "../screens/user/ProfileScreen";
import { ShopDetailScreen } from "../screens/user/ShopDetailScreen";

const Stack = createNativeStackNavigator();
const UserTab = createBottomTabNavigator();

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

// Tabs available to regular users.
function UserBottomTabs() {
  return (
    <UserTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          paddingTop: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
        },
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

// Temporary workspace for shop owners and admins.
function RoleWorkspacePlaceholder() {
  const { user, logout } = useAuth();
  return (
    <View style={styles.centerBox}>
      <MaterialCommunityIcons
        name={
          user?.role === "ADMIN" ? "shield-crown-outline" : "storefront-outline"
        }
        size={48}
        color={COLORS.primary}
      />
      <Text style={styles.placeholderTitle}>
        Không Gian Làm Việc Dành Riêng Cho [{user?.role}]
      </Text>
      <Text style={styles.placeholderSub}>
        Xin chào {user?.fullName}! Bạn đang đăng nhập với quyền {user?.role}.
        Toàn bộ các màn hình Quản lý Quán & Kiểm duyệt Admin chuyên sâu sẽ được
        lắp vào nhánh này ở Phần 2.
      </Text>
      <TouchableOpacity style={styles.switchRoleBtn} onPress={logout}>
        <Ionicons name="log-out-outline" size={18} color={COLORS.white} />
        <Text style={{ color: COLORS.white, fontWeight: "800" }}>
          Đăng xuất để chuyển sang tài khoản khác
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export const AppNavigator: React.FC = () => {
  const { user, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Auth" component={AuthScreen} />
        ) : user.role === "USER" ? (
          <>
            <Stack.Screen name="UserTabs" component={UserBottomTabs} />
            <Stack.Screen name="ShopDetail" component={ShopDetailScreen} />
          </>
        ) : (
          <Stack.Screen
            name="RoleWorkspace"
            component={RoleWorkspacePlaceholder}
          />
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
  placeholderTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.textMain,
    textAlign: "center",
  },
  placeholderSub: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  switchRoleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 8,
  },
});
