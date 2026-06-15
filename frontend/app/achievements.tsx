// Achievements screen — vertical list of achievement cards with progress bars.
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenHeader } from "@/src/components/ScreenHeader";
import { ACHIEVEMENTS } from "@/src/game/constants";
import { useProfile } from "@/src/state/profile";
import { colors, fonts, radii, shadows, spacing } from "@/src/theme";

export default function AchievementsScreen() {
  const { profile } = useProfile();

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title="Achievements" coins={profile.coins} testIDPrefix="achievements" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {ACHIEVEMENTS.map((a) => {
          const value = profile.stats[a.metric];
          const claimed = profile.achievementsClaimed.includes(a.id);
          const pct = Math.min(1, value / a.target);
          return (
            <View
              key={a.id}
              style={styles.card}
              testID={`achievement-${a.id}`}
            >
              <View
                style={[
                  styles.iconBubble,
                  claimed && styles.iconBubbleClaimed,
                ]}
              >
                <Ionicons
                  name={claimed ? "checkmark" : "trophy-outline"}
                  size={20}
                  color={claimed ? colors.inverse : colors.ink}
                />
              </View>
              <View style={styles.cardBody}>
                <View style={styles.cardHead}>
                  <Text style={styles.title}>{a.title}</Text>
                  <View style={styles.rewardChip}>
                    <View style={[styles.coinDot, { backgroundColor: colors.coin }]} />
                    <Text style={styles.rewardText}>{a.reward}</Text>
                  </View>
                </View>
                <Text style={styles.desc}>{a.description}</Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${pct * 100}%` },
                      claimed && { backgroundColor: colors.ink },
                    ]}
                  />
                </View>
                <Text style={styles.progressLabel}>
                  {Math.min(value, a.target)} / {a.target}
                  {claimed ? " · Claimed" : ""}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  card: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.md,
    alignItems: "flex-start",
    ...shadows.icon,
  },
  iconBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.board,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBubbleClaimed: { backgroundColor: colors.accent },
  cardBody: { flex: 1, gap: 6 },
  cardHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.ink,
    fontWeight: "700",
  },
  desc: {
    fontFamily: fonts.sans,
    color: colors.inkMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.board,
    borderRadius: 3,
    overflow: "hidden",
    marginTop: 4,
  },
  progressFill: {
    height: 6,
    backgroundColor: colors.accent,
    borderRadius: 3,
  },
  progressLabel: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.inkMuted,
    fontWeight: "600",
    letterSpacing: 0.4,
  },
  rewardChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.board,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  rewardText: {
    fontFamily: fonts.sans,
    fontWeight: "700",
    color: colors.ink,
    fontSize: 12,
  },
  coinDot: { width: 8, height: 8, borderRadius: 4 },
});
