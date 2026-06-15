// Statistics screen — bento grid of player metrics + local Top 10 leaderboard.
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenHeader } from "@/src/components/ScreenHeader";
import { useProfile } from "@/src/state/profile";
import { colors, fonts, radii, shadows, spacing } from "@/src/theme";

export default function StatsScreen() {
  const { profile } = useProfile();
  const stats = profile.stats;
  const avg = stats.gamesPlayed
    ? Math.round(stats.totalScore / stats.gamesPlayed)
    : 0;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title="Statistics" coins={profile.coins} testIDPrefix="stats" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.bigCard} testID="stat-games-played-card">
          <Text style={styles.bigLabel}>GAMES PLAYED</Text>
          <Text style={styles.bigValue}>{stats.gamesPlayed}</Text>
        </View>

        <View style={styles.row}>
          <Stat label="HIGHEST SCORE" value={stats.highestScore} testID="stat-highest-score-card" />
          <Stat label="AVERAGE SCORE" value={avg} testID="stat-average-score-card" />
        </View>
        <View style={styles.row}>
          <Stat label="FOOD EATEN" value={stats.totalFood} testID="stat-food-eaten-card" />
          <Stat label="POWER-UPS" value={stats.totalPowerups} testID="stat-powerups-card" />
        </View>
        <View style={styles.row}>
          <Stat label="COINS EARNED" value={stats.totalCoinsEarned} testID="stat-coins-card" />
          <Stat
            label="OWNED SKINS"
            value={profile.ownedSkins.length}
            testID="stat-skins-card"
          />
        </View>

        {/* Top 10 leaderboard */}
        <Text style={styles.section}>TOP SCORES</Text>
        <View style={styles.leaderboard} testID="leaderboard">
          {profile.leaderboard.length === 0 ? (
            <View style={styles.empty} testID="leaderboard-empty">
              <Ionicons name="trophy-outline" size={28} color={colors.inkSoft} />
              <Text style={styles.emptyTitle}>No runs logged yet</Text>
              <Text style={styles.emptyBody}>
                Finish a game with a score above zero to claim a slot.
              </Text>
            </View>
          ) : (
            profile.leaderboard.map((entry, i) => (
              <View
                key={`${entry.score}-${entry.date}-${i}`}
                style={[styles.lbRow, i === 0 && styles.lbRowTop]}
                testID={`leaderboard-entry-${i + 1}`}
              >
                <View
                  style={[
                    styles.rankBubble,
                    i === 0 && styles.rankBubbleTop,
                  ]}
                >
                  <Text
                    style={[
                      styles.rankText,
                      i === 0 && styles.rankTextTop,
                    ]}
                  >
                    {i + 1}
                  </Text>
                </View>
                <Text style={styles.lbScore}>{entry.score}</Text>
                <Text style={styles.lbDate}>{formatDate(entry.date)}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function formatDate(iso: string): string {
  // Display "MMM DD" (no year) to keep rows tight; iso is "YYYY-MM-DD".
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const m = months[Number(parts[1]) - 1] ?? "?";
  return `${m} ${Number(parts[2])}`;
}

function Stat({
  label,
  value,
  testID,
}: {
  label: string;
  value: number;
  testID: string;
}) {
  return (
    <View style={styles.smallCard} testID={testID}>
      <Text style={styles.smallLabel}>{label}</Text>
      <Text style={styles.smallValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  bigCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.icon,
  },
  bigLabel: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.inkMuted,
    fontWeight: "700",
    letterSpacing: 1.6,
    marginBottom: spacing.sm,
  },
  bigValue: {
    fontFamily: fonts.display,
    fontSize: 56,
    color: colors.ink,
    fontWeight: "700",
    letterSpacing: -1.5,
  },
  row: { flexDirection: "row", gap: spacing.md },
  smallCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    ...shadows.icon,
  },
  smallLabel: {
    fontFamily: fonts.sans,
    fontSize: 10,
    color: colors.inkMuted,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  smallValue: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: colors.ink,
    fontWeight: "700",
    letterSpacing: -0.8,
  },
  section: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.inkMuted,
    fontWeight: "700",
    letterSpacing: 1.6,
    marginTop: spacing.md,
    marginLeft: spacing.xs,
  },
  leaderboard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    ...shadows.icon,
  },
  empty: {
    alignItems: "center",
    paddingVertical: spacing.xl,
    gap: 6,
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.ink,
    marginTop: spacing.xs,
    fontWeight: "600",
  },
  emptyBody: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.inkMuted,
    textAlign: "center",
    paddingHorizontal: spacing.lg,
  },
  lbRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  lbRowTop: { borderBottomColor: colors.border },
  rankBubble: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.board,
    alignItems: "center",
    justifyContent: "center",
  },
  rankBubbleTop: { backgroundColor: colors.accent },
  rankText: {
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: "700",
    color: colors.ink,
  },
  rankTextTop: { color: colors.inverse },
  lbScore: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 22,
    color: colors.ink,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  lbDate: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.inkMuted,
    fontWeight: "500",
  },
});
