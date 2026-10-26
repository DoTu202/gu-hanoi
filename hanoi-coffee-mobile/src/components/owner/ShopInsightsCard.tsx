import React, { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useShopInsights } from "../../hooks/useShopInsights";
import { COLORS } from "../../theme/theme";
import { InsightsRange, ShopInsights } from "../../types/api.types";
import { SectionCard } from "../ui/SectionCard";
import { SegmentedControl, SegmentOption } from "../ui/SegmentedControl";
import { StatStrip } from "../ui/StatStrip";

// Màu cột: màu nhấn thương hiệu, đã qua dataviz validator (độ sáng, độ đậm, tương phản ≥ 3:1).
const BAR_COLOR = "#C85A32";
const CHART_HEIGHT = 96;

const RANGE_OPTIONS: SegmentOption<InsightsRange>[] = [
  { value: "7d", label: "7 ngày" },
  { value: "30d", label: "30 ngày" },
];

/** "2026-10-26" → "26/10" */
const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export interface ShopInsightsCardProps {
  shopId: string;
}

/** Thẻ thống kê của quán: lượt xem/đọc/chỉ đường, biểu đồ lượt xem theo ngày, review và chat. */
export const ShopInsightsCard: React.FC<ShopInsightsCardProps> = ({ shopId }) => {
  const { insights, range, setRange, loading, error } = useShopInsights(shopId);

  return (
    <SectionCard
      title="THỐNG KÊ QUÁN"
      icon={<Ionicons name="stats-chart-outline" size={16} color={COLORS.primary} />}
    >
      <SegmentedControl options={RANGE_OPTIONS} value={range} onChange={setRange} />

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 24 }} />
      ) : error || !insights ? (
        <Text style={styles.muted}>Không tải được thống kê. Kéo xuống để thử lại.</Text>
      ) : (
        <InsightsBody insights={insights} />
      )}
    </SectionCard>
  );
};

const InsightsBody: React.FC<{ insights: ShopInsights }> = ({ insights }) => {
  const { totals, reviews, chats } = insights;
  return (
    <>
      <StatStrip
        items={[
          { value: totals.views, label: "Lượt xem bản đồ" },
          { value: totals.detailReads, label: "Đọc bài" },
          { value: totals.directions, label: "Chỉ đường" },
          { value: totals.newBookmarks, label: "Lưu quán mới" },
        ]}
      />
      <DailyViewsChart daily={insights.daily} />
      <View style={styles.summaryRow}>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Đánh giá mới</Text>
          <Text style={styles.summaryValue}>{reviews.count}</Text>
          {reviews.count > 0 ? (
            <Text style={styles.muted}>
              Đồ uống {reviews.avgDrink ?? "–"} • Phục vụ {reviews.avgService ?? "–"} • Không
              gian {reviews.avgSpace ?? "–"}
            </Text>
          ) : null}
        </View>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Tin nhắn khách</Text>
          <Text style={styles.summaryValue}>{chats.customerMessages}</Text>
          <Text style={styles.muted}>{chats.newConversations} hội thoại mới</Text>
        </View>
      </View>
      <Text style={styles.muted}>
        Đang có {insights.activeBookmarks} người lưu quán • Điểm hiện tại{" "}
        {insights.score.overallExperienceScore}/10
      </Text>
    </>
  );
};

/**
 * Biểu đồ cột lượt xem theo ngày (1 chuỗi nên không cần chú thích; tiêu đề đã gọi tên).
 * Chỉ ghi nhãn ngày cao nhất và hôm nay; chạm vào cột để xem giá trị của ngày đó.
 */
const DailyViewsChart: React.FC<{ daily: ShopInsights["daily"] }> = ({ daily }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const max = useMemo(() => Math.max(1, ...daily.map((d) => d.views)), [daily]);
  const peakIndex = useMemo(
    () => daily.reduce((best, d, i) => (d.views > daily[best].views ? i : best), 0),
    [daily]
  );
  const lastIndex = daily.length - 1;
  const focus = selected ?? lastIndex;
  const total = daily.reduce((sum, d) => sum + d.views, 0);

  return (
    <View
      accessible
      accessibilityLabel={`Lượt xem theo ngày: tổng ${total}, cao nhất ${daily[peakIndex]?.views ?? 0} vào ${shortDate(daily[peakIndex]?.date ?? "")}`}
    >
      <Text style={styles.chartTitle}>Lượt xem theo ngày</Text>
      <Text style={styles.chartFocus}>
        {shortDate(daily[focus].date)}: <Text style={styles.chartFocusValue}>{daily[focus].views}</Text>{" "}
        lượt xem
      </Text>
      <View style={styles.chart}>
        {daily.map((day, i) => {
          const isFocus = i === focus;
          const height = day.views === 0 ? 2 : Math.max(4, (day.views / max) * CHART_HEIGHT);
          return (
            <TouchableOpacity
              key={day.date}
              style={styles.barSlot}
              onPress={() => setSelected(i)}
              accessibilityLabel={`${shortDate(day.date)}: ${day.views} lượt xem`}
            >
              <View
                style={[
                  styles.bar,
                  {
                    height,
                    backgroundColor: day.views === 0 ? COLORS.border : BAR_COLOR,
                    opacity: isFocus || selected === null ? 1 : 0.55,
                  },
                ]}
              />
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={styles.axisRow}>
        <Text style={styles.axisText}>{shortDate(daily[0].date)}</Text>
        {peakIndex !== 0 && peakIndex !== lastIndex && daily[peakIndex].views > 0 ? (
          <Text style={styles.axisText}>
            Cao nhất {shortDate(daily[peakIndex].date)} ({daily[peakIndex].views})
          </Text>
        ) : null}
        <Text style={styles.axisText}>Hôm nay</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  muted: { fontSize: 11.5, color: COLORS.textMuted, lineHeight: 16 },
  chartTitle: { fontSize: 12, fontWeight: "800", color: COLORS.textMain, marginTop: 4 },
  chartFocus: { fontSize: 11.5, color: COLORS.textMuted, marginBottom: 6 },
  chartFocusValue: { fontWeight: "800", color: COLORS.textMain },
  chart: {
    height: CHART_HEIGHT,
    flexDirection: "row",
    alignItems: "flex-end",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  // Khe 2px giữa các cột (1px mỗi bên); vùng chạm cao bằng cả biểu đồ.
  barSlot: { flex: 1, height: "100%", justifyContent: "flex-end", paddingHorizontal: 1 },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axisRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  axisText: { fontSize: 10.5, color: COLORS.textMuted },
  summaryRow: { flexDirection: "row", gap: 10 },
  summaryBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 10,
    gap: 2,
  },
  summaryLabel: { fontSize: 11, fontWeight: "700", color: COLORS.textMuted },
  summaryValue: { fontSize: 18, fontWeight: "800", color: COLORS.textMain },
});
