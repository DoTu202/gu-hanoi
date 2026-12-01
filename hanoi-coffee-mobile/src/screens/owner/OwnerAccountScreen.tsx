import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { OwnerProfileCard } from "../../components/owner";
import { AccountSettingsCard } from "../../components/user";
import { AppScreenHeader, LogoutChip } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useMerchantShops, useOwnerInbox, useResponsive } from "../../hooks";
import { COLORS, SPACING } from "../../theme/theme";

/** Tab Tài khoản của Chủ quán: hồ sơ, chỉ số, cài đặt tài khoản và đăng xuất. */
export const OwnerAccountScreen: React.FC = () => {
  const { user } = useAuth();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const merchant = useMerchantShops();
  const inbox = useOwnerInbox();

  return (
    <View style={styles.safeArea}>
      <AppScreenHeader
        kicker="Tài khoản"
        title={user?.fullName || "Chủ quán"}
        showBrandLogo
        rightSlot={
          <LogoutChip
            confirm={{
              title: "Đăng xuất",
              message: "Bạn muốn đăng xuất khỏi tài khoản chủ quán?",
            }}
          />
        }
      />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: SPACING.sm,
          paddingBottom: SPACING.xxl,
          alignItems: "center",
        }}
      >
        <View style={{ width: "100%", maxWidth: contentMaxWidth, gap: SPACING.md }}>
          <OwnerProfileCard
            fullName={user?.fullName}
            email={user?.email}
            avatarUrl={user?.avatarUrl}
            shopCount={merchant.ownedShops.length}
            unrepliedCount={inbox.unrepliedCount}
          />
          <AccountSettingsCard />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
});
