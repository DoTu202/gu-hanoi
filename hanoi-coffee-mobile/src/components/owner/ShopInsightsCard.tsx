import React, { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { useShopInsights } from "../../hooks/useShopInsights";
import { COLORS } from "../../theme/theme";
import { InsightsRange, ShopInsights } from "../../types/api.types";
import { SectionCard } from "../ui/SectionCard";
import { SegmentedControl, SegmentOption } from "../ui/SegmentedControl";
import { StatStrip } from "../ui/StatStrip";

// Màu cột: cam đậm `accent`, tương phản 5.2:1 với nền thẻ (cột cần ≥ 3:1).
const BAR_COLOR = COLORS.accent;
const CHART_HEIGHT = 96;

const RANGE_OPTIONS: SegmentOption<InsightsRange>[] = [
  { value: "7d", label: "7 ngày" },
  { value: "30d", label: "30 ngày" },
];

/** "2026-10-26" → "26/10" */
const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** "+25%", "−10%", "mới" (kỳ trước bằng 0), hoặc null khi cả hai kỳ đều 0. */
function formatDelta(current: number, previous: number): string | null {
  if (current === 0 && previous === 0) return null;
  if (previous === 0) return "mới";
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return "±0%";
  return pct > 0 ? `+${pct}%` : `−${Math.abs(pct)}%`;
}

export interface ShopInsightsCardProps {
  shopId: string;
}

const COMPARE_METRICS: Array<{ key: keyof ShopInsights["totals"]; label: string }> = [
  { key: "views", label: "Lượt xem" },
  { key: "detailReads", label: "Đọc bài" },
  { key: "directions", label: "Chỉ đường" },
  { key: "newBookmarks", label: "Lưu quán" },
];

/** Thẻ thống kê của quán: lượt xem/đọc/chỉ đường, biểu đồ lượt xem theo ngày, review và chat. */
export const ShopInsightsCard: React.FC<ShopInsightsCardProps> = ({ shopId }) => {
  const { insights, range, setRange, loading, error } = useShopInsights(shopId);

  return (
    <SectionCard
      title="Thống kê quán"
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
  const { totals, previousTotals, reviews, chats, districtRank } = insights;
  const rangeLabel = insights.range === "7d" ? "7 ngày" : "30 ngày";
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
      <View style={styles.compareRow}>
        {COMPARE_METRICS.map(({ key, label }) => {
          const delta = formatDelta(totals[key], previousTotals[key]);
          const tone =
            delta === null || delta === "±0%"
              ? COLORS.textMuted
              : delta.startsWith("−")
                ? COLORS.danger
                : COLORS.success;
          return (
            <View key={key} style={styles.compareCell}>
              <Text style={[styles.compareValue, { color: tone }]}>{delta ?? "–"}</Text>
              <Text style={styles.compareLabel}>{label}</Text>
            </View>
          );
        })}
      </View>
      <Text style={styles.compareCaption}>So với {rangeLabel} liền trước</Text>
      <DailyViewsChart daily={insights.daily} />
      <View style={styles.summaryRow}>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Đánh giá mới</Text>
          <Text style={styles.summaryValue}>
            {reviews.count}
            <Text style={styles.summaryPrev}> / kỳ trước {reviews.previousCount}</Text>
          </Text>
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
      <View style={styles.summaryRow}>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Hạng trong quận</Text>
          {districtRank ? (
            <>
              <Text style={styles.summaryValue}>
                #{districtRank.rank}
                <Text style={styles.summaryPrev}> / {districtRank.total} quán</Text>
              </Text>
              <Text style={styles.muted}>Quận {districtRank.district}, theo điểm tổng</Text>
            </>
          ) : (
            <Text style={styles.muted}>Chưa xếp hạng khi quán chưa hiển thị công khai</Text>
          )}
        </View>
        <View
          style={[styles.summaryBox, reviews.unrepliedCount > 0 && styles.summaryBoxAlert]}
        >
          <Text style={styles.summaryLabel}>Chờ phản hồi</Text>
          <Text
            style={[
              styles.summaryValue,
              reviews.unrepliedCount > 0 && { color: COLORS.accent },
            ]}
          >
            {reviews.unrepliedCount}
          </Text>
          <Text style={styles.muted}>đánh giá chưa được quán trả lời</Text>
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
  chartTitle: { fontSize: 12, fontWeight: "700", color: COLORS.textMain, marginTop: 4 },
  chartFocus: { fontSize: 11.5, color: COLORS.textMuted, marginBottom: 6 },
  chartFocusValue: { fontWeight: "700", color: COLORS.textMain },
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
  summaryValue: { fontSize: 18, fontWeight: "700", color: COLORS.textMain },
  summaryPrev: { fontSize: 11.5, fontWeight: "600", color: COLORS.textMuted },
  summaryBoxAlert: { backgroundColor: COLORS.brandSoft },
  compareRow: { flexDirection: "row" },
  compareCell: { flex: 1, alignItems: "center", gap: 1 },
  compareValue: { fontSize: 13, fontWeight: "700" },
  compareLabel: { fontSize: 10.5, color: COLORS.textMuted },
  compareCaption: { fontSize: 10.5, color: COLORS.textMuted, textAlign: "center", marginTop: -4 },
});
