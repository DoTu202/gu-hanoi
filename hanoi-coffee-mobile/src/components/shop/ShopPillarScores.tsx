import React, { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS } from "../../theme/theme";
import { SectionCard } from "../ui/SectionCard";

export interface ShopPillarScoresProps {
  drinkScore: number;
  serviceScore: number;
  spaceScore: number;
}

/** Thanh điểm biên tập 3 trụ cột (Đồ uống 45% • Phục vụ 35% • Không gian 20%). */
export const ShopPillarScores: React.FC<ShopPillarScoresProps> = ({
  drinkScore,
  serviceScore,
  spaceScore,
}) => (
  <SectionCard title="ĐIỂM TRẢI NGHIỆM 3 TRỤ CỘT (45% ĐỒ UỐNG • 35% PHỤC VỤ • 20% KHÔNG GIAN)">
    <ScoreBar
      icon={<MaterialCommunityIcons name="coffee-outline" size={15} color="#B45309" />}
      label="Chất lượng Đồ uống & Hạt"
      score={drinkScore}
      color="#B45309"
    />
    <ScoreBar
      icon={<Ionicons name="happy-outline" size={15} color="#059669" />}
      label="Thái độ Phục vụ & Barista"
      score={serviceScore}
      color="#059669"
    />
    <ScoreBar
      icon={<Ionicons name="leaf-outline" size={15} color="#2563EB" />}
      label="Không gian & Công thái học"
      score={spaceScore}
      color="#2563EB"
    />
  </SectionCard>
);

const ScoreBar: React.FC<{
  icon: ReactNode;
  label: string;
  score: number;
  color: string;
}> = ({ icon, label, score, color }) => (
  <View style={{ gap: 4 }}>
    <View style={styles.labelRow}>
      <View style={styles.iconLabel}>
        {icon}
        <Text style={styles.labelText}>{label}</Text>
      </View>
      <Text style={styles.valueText}>{score} / 10</Text>
    </View>
    <View style={styles.track}>
      <View
        style={[styles.fill, { width: `${Math.min(score * 10, 100)}%`, backgroundColor: color }]}
      />
    </View>
  </View>
);

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconLabel: { flexDirection: "row", alignItems: "center", gap: 6 },
  labelText: { fontSize: 12, fontWeight: "600", color: COLORS.textMain },
  valueText: { fontSize: 12, fontWeight: "800", color: COLORS.textMain },
  track: {
    height: 8,
    backgroundColor: COLORS.subtle,
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 4 },
});
