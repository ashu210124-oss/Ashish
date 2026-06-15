// Statistics screen — bento grid of player metrics.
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
      </ScrollView>
    </SafeAreaView>
  );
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
});
