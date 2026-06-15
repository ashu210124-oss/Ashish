// Home / main menu screen. Premium minimal layout with a giant serif "SNAKE"
// title, high score subtitle, primary Play CTA, daily reward chip, and a
// row of secondary icon buttons leading to Shop / Achievements / Stats / Settings.
//
// Motion: spring/fade entrance for the title block, CTA, and menu items via
// react-native-reanimated layout animations. The coin chip pulses any time
// the underlying coin balance changes (purchases, daily reward, end-of-game).

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { Button } from "@/src/components/Button";
import { IconButton } from "@/src/components/IconButton";
import { DAILY_REWARD_COINS, MAPS, SKINS } from "@/src/game/constants";
import { todayKey, useProfile } from "@/src/state/profile";
import { colors, fonts, radii, shadows, spacing } from "@/src/theme";

export default function HomeScreen() {
  const router = useRouter();
  const { profile, update } = useProfile();
  const [rewardOpen, setRewardOpen] = useState(false);

  const canClaim = profile.dailyRewardLast !== todayKey();
  const skin = useMemo(
    () => SKINS.find((s) => s.id === profile.selectedSkin) ?? SKINS[0],
    [profile.selectedSkin],
  );

  const claim = (): void => {
    if (!canClaim) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    update((p) => ({
      ...p,
      coins: p.coins + DAILY_REWARD_COINS,
      dailyRewardLast: todayKey(),
      stats: { ...p.stats, totalCoinsEarned: p.stats.totalCoinsEarned + DAILY_REWARD_COINS },
    }));
    setRewardOpen(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Top row: coins + daily reward */}
        <Animated.View
          entering={FadeIn.duration(420)}
          style={styles.topRow}
        >
          <CoinChip value={profile.coins} testID="home-coins-chip" />

          <Pressable
            testID="home-daily-reward-button"
            onPress={() => setRewardOpen(true)}
            style={({ pressed }) => [
              styles.dailyChip,
              canClaim && styles.dailyChipActive,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name={canClaim ? "gift" : "gift-outline"}
              size={16}
              color={canClaim ? colors.inverse : colors.inkMuted}
            />
            <Text
              style={[
                styles.dailyText,
                canClaim && { color: colors.inverse },
              ]}
            >
              {canClaim ? "Daily Reward" : "Claimed"}
            </Text>
          </Pressable>
        </Animated.View>

        {/* Title block */}
        <Animated.View
          entering={FadeInDown.duration(620).delay(120)}
          style={styles.titleBlock}
        >
          <Text style={styles.eyebrow}>PREMIUM EDITION</Text>
          <Text style={styles.title} testID="home-title">
            Snake
          </Text>
          <View style={styles.previewRow}>
            {[0, 1, 2, 3, 4].map((i) => (
              <View
                key={i}
                style={[
                  styles.previewCell,
                  {
                    backgroundColor: skin.color,
                    borderWidth: skin.border ? 1 : 0,
                    borderColor: skin.border ?? "transparent",
                    transform: [{ scale: 1 - i * 0.06 }],
                    opacity: 1 - i * 0.08,
                  },
                ]}
              />
            ))}
            <View
              style={[
                styles.previewCell,
                styles.previewFood,
              ]}
            />
          </View>
          <Text style={styles.subtitle} testID="home-high-score">
            High Score · {profile.stats.highestScore}
          </Text>
        </Animated.View>

        {/* Map chip row */}
        <Animated.View
          entering={FadeInUp.duration(500).delay(220)}
          style={styles.mapBlock}
        >
          <Text style={styles.sectionEyebrow}>MAP</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.mapChipRow}
            style={styles.mapChipRowScroller}
            testID="home-map-chip-row"
          >
            {MAPS.map((m) => {
              const active = profile.settings.mapVariant === m.id;
              return (
                <Pressable
                  key={m.id}
                  testID={`home-map-chip-${m.id}`}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    update((p) => ({
                      ...p,
                      settings: { ...p.settings, mapVariant: m.id },
                    }));
                  }}
                  style={({ pressed }) => [
                    styles.mapChip,
                    active && styles.mapChipActive,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Text style={[styles.mapChipText, active && styles.mapChipTextActive]}>
                    {m.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>

        {/* CTA */}
        <Animated.View
          entering={FadeInUp.duration(500).delay(280)}
          style={styles.ctaWrap}
        >
          <Button
            testID="home-play-button"
            label="Play"
            onPress={() => router.push("/game")}
            leading={<Ionicons name="play" size={20} color={colors.inverse} />}
          />
        </Animated.View>

        {/* Menu icons — staggered entrance */}
        <View style={styles.menuRow}>
          <MenuItem
            testID="home-shop-button"
            icon="pricetag-outline"
            label="Shop"
            delay={420}
            onPress={() => router.push("/shop")}
          />
          <MenuItem
            testID="home-achievements-button"
            icon="trophy-outline"
            label="Achievements"
            delay={500}
            onPress={() => router.push("/achievements")}
          />
          <MenuItem
            testID="home-stats-button"
            icon="stats-chart-outline"
            label="Stats"
            delay={580}
            onPress={() => router.push("/stats")}
          />
          <MenuItem
            testID="home-settings-button"
            icon="settings-outline"
            label="Settings"
            delay={660}
            onPress={() => router.push("/settings")}
          />
        </View>
      </ScrollView>

      {/* Daily reward modal */}
      <Modal
        visible={rewardOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRewardOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setRewardOpen(false)}
        >
          <Pressable
            style={styles.modalCard}
            onPress={() => undefined}
            testID="daily-reward-modal"
          >
            <View style={styles.giftCircle}>
              <Ionicons name="gift" size={40} color={colors.accent} />
            </View>
            <Text style={styles.modalTitle}>Daily Reward</Text>
            <Text style={styles.modalBody}>
              {canClaim
                ? `Claim your daily ${DAILY_REWARD_COINS} coins and come back tomorrow for more.`
                : "You've already claimed today. Come back tomorrow."}
            </Text>
            <View style={styles.modalRewardRow}>
              <View style={[styles.coinDot, { backgroundColor: colors.coin }]} />
              <Text style={styles.modalRewardText}>+{DAILY_REWARD_COINS}</Text>
            </View>
            <Button
              testID="daily-reward-claim-button"
              label={canClaim ? "Claim" : "Close"}
              onPress={canClaim ? claim : () => setRewardOpen(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

// --- Subcomponents ---------------------------------------------------------

function CoinChip({ value, testID }: { value: number; testID: string }) {
  const scale = useSharedValue(1);
  const prevRef = useRef(value);

  useEffect(() => {
    if (prevRef.current !== value) {
      scale.value = withSequence(
        withTiming(1.18, { duration: 140 }),
        withTiming(1, { duration: 220 }),
      );
      prevRef.current = value;
    }
  }, [value, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.coinChip, animStyle]} testID={testID}>
      <View style={[styles.coinDot, { backgroundColor: colors.coin }]} />
      <Text style={styles.coinText}>{value}</Text>
    </Animated.View>
  );
}

function MenuItem({
  icon,
  label,
  onPress,
  testID,
  delay,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  testID: string;
  delay: number;
}) {
  return (
    <Animated.View
      entering={FadeInUp.duration(500).delay(delay)}
      style={styles.menuItem}
    >
      <IconButton testID={testID} icon={icon} onPress={onPress} size={56} />
      <Text style={styles.menuLabel}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.sm,
  },
  coinChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  coinDot: { width: 10, height: 10, borderRadius: 5 },
  coinText: { fontFamily: fonts.sans, fontWeight: "700", color: colors.ink, fontSize: 14 },
  dailyChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dailyChipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
    ...shadows.button,
  },
  dailyText: { fontFamily: fonts.sans, fontWeight: "600", color: colors.inkMuted, fontSize: 13 },
  titleBlock: {
    alignItems: "center",
    marginTop: spacing.xxl,
    marginBottom: spacing.xl,
  },
  eyebrow: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: "700",
    color: colors.inkMuted,
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 88,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -2,
    lineHeight: 96,
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  previewCell: {
    width: 22,
    height: 22,
    borderRadius: 8,
  },
  previewFood: {
    backgroundColor: colors.food,
    borderRadius: 11,
    marginLeft: 8,
  },
  subtitle: {
    fontFamily: fonts.sans,
    color: colors.inkMuted,
    fontSize: 15,
    letterSpacing: 0.4,
  },
  ctaWrap: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xxl,
  },
  mapBlock: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  sectionEyebrow: {
    fontFamily: fonts.sans,
    fontSize: 10,
    fontWeight: "700",
    color: colors.inkMuted,
    letterSpacing: 1.6,
    paddingHorizontal: spacing.xs,
  },
  mapChipRowScroller: {
    height: 56,
  },
  mapChipRow: {
    paddingHorizontal: spacing.xs,
    gap: spacing.sm,
    alignItems: "center",
    height: 56,
  },
  mapChip: {
    height: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  mapChipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  mapChipText: {
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: "600",
    color: colors.inkMuted,
    letterSpacing: 0.2,
  },
  mapChipTextActive: {
    color: colors.inverse,
  },
  menuRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: spacing.sm,
  },
  menuItem: { alignItems: "center", gap: spacing.sm },
  menuLabel: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.inkMuted,
    fontWeight: "600",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
    ...shadows.card,
  },
  giftCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(216, 107, 82, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  modalTitle: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: colors.ink,
  },
  modalBody: {
    fontFamily: fonts.sans,
    color: colors.inkMuted,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  modalRewardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  modalRewardText: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.ink,
    fontWeight: "700",
  },
});
