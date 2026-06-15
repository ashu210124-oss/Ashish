// Settings screen — toggles for sound/music/vibration and a segmented control
// for difficulty + swipe-only control toggle.
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { ScreenHeader } from "@/src/components/ScreenHeader";
import { DIFFICULTY_LABEL } from "@/src/game/constants";
import type { Difficulty } from "@/src/game/types";
import { useProfile } from "@/src/state/profile";
import { colors, fonts, radii, shadows, spacing } from "@/src/theme";

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "expert"];

export default function SettingsScreen() {
  const { profile, update } = useProfile();
  const s = profile.settings;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title="Settings" coins={profile.coins} testIDPrefix="settings" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Row
            testID="settings-sound-toggle"
            label="Sound effects"
            value={s.soundOn}
            onChange={(v) =>
              update((p) => ({ ...p, settings: { ...p.settings, soundOn: v } }))
            }
          />
          <Divider />
          <Row
            testID="settings-music-toggle"
            label="Background music"
            value={s.musicOn}
            onChange={(v) =>
              update((p) => ({ ...p, settings: { ...p.settings, musicOn: v } }))
            }
          />
          <Divider />
          <Row
            testID="settings-vibration-toggle"
            label="Haptics"
            value={s.vibrationOn}
            onChange={(v) =>
              update((p) => ({ ...p, settings: { ...p.settings, vibrationOn: v } }))
            }
          />
          <Divider />
          <Row
            testID="settings-swipe-only-toggle"
            label="Hide on-screen D-pad"
            value={s.swipeOnly}
            onChange={(v) =>
              update((p) => ({ ...p, settings: { ...p.settings, swipeOnly: v } }))
            }
          />
        </View>

        <Text style={styles.section}>DIFFICULTY</Text>
        <View style={styles.segmented} testID="settings-difficulty-control">
          {DIFFICULTIES.map((d) => {
            const active = s.difficulty === d;
            return (
              <Pressable
                key={d}
                testID={`settings-difficulty-${d}`}
                onPress={() => {
                  void Haptics.selectionAsync();
                  update((p) => ({
                    ...p,
                    settings: { ...p.settings, difficulty: d },
                  }));
                }}
                style={[styles.segment, active && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {DIFFICULTY_LABEL[d]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.footnote}>
          Background music and sound effects are wired to your preferences and
          activate when audio is bundled with the production build.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({
  label,
  value,
  onChange,
  testID,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  testID: string;
}) {
  return (
    <View style={styles.row} testID={testID}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={(v) => {
          void Haptics.selectionAsync();
          onChange(v);
        }}
        trackColor={{ false: colors.inkSoft, true: colors.accent }}
        thumbColor={colors.surface}
        ios_backgroundColor={colors.inkSoft}
      />
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    ...shadows.icon,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  rowLabel: {
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.ink,
    fontWeight: "500",
  },
  divider: { height: 1, backgroundColor: colors.border },
  section: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.inkMuted,
    fontWeight: "700",
    letterSpacing: 1.6,
    marginTop: spacing.md,
    marginLeft: spacing.xs,
  },
  segmented: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    padding: 4,
    ...shadows.icon,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm + 4,
    alignItems: "center",
    borderRadius: radii.pill,
  },
  segmentActive: { backgroundColor: colors.ink },
  segmentText: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.inkMuted,
    fontWeight: "600",
  },
  segmentTextActive: { color: colors.inverse },
  footnote: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.inkMuted,
    lineHeight: 18,
    marginTop: spacing.md,
  },
});
