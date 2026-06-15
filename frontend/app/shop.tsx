// Shop screen — grid of unlockable snake skins.
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { ScreenHeader } from "@/src/components/ScreenHeader";
import { SKINS } from "@/src/game/constants";
import { useProfile } from "@/src/state/profile";
import { colors, fonts, radii, shadows, spacing } from "@/src/theme";

export default function ShopScreen() {
  const { profile, update } = useProfile();

  const handlePress = (id: string, cost: number): void => {
    const owned = profile.ownedSkins.includes(id);
    if (owned) {
      void Haptics.selectionAsync();
      update((p) => ({ ...p, selectedSkin: id }));
      return;
    }
    if (profile.coins < cost) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    update((p) => ({
      ...p,
      coins: p.coins - cost,
      ownedSkins: [...p.ownedSkins, id],
      selectedSkin: id,
    }));
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScreenHeader title="Shop" coins={profile.coins} testIDPrefix="shop" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          Unlock skins with coins. Tap an owned skin to equip it.
        </Text>
        <View style={styles.grid}>
          {SKINS.map((s) => {
            const owned = profile.ownedSkins.includes(s.id);
            const selected = profile.selectedSkin === s.id;
            return (
              <Pressable
                key={s.id}
                testID={`shop-skin-${s.id}`}
                onPress={() => handlePress(s.id, s.cost)}
                style={({ pressed }) => [
                  styles.card,
                  selected && styles.cardSelected,
                  pressed && styles.cardPressed,
                ]}
              >
                <View style={styles.preview}>
                  {[0, 1, 2, 3].map((i) => (
                    <View
                      key={i}
                      style={[
                        styles.previewCell,
                        {
                          backgroundColor: s.color,
                          opacity: 1 - i * 0.12,
                          borderWidth: s.border ? 1 : 0,
                          borderColor: s.border ?? "transparent",
                        },
                      ]}
                    />
                  ))}
                </View>
                <Text style={styles.skinName}>{s.name}</Text>
                {selected ? (
                  <View style={styles.statusPillSelected}>
                    <Ionicons name="checkmark" size={12} color={colors.inverse} />
                    <Text style={styles.statusTextLight}>Equipped</Text>
                  </View>
                ) : owned ? (
                  <View style={styles.statusPillOwned}>
                    <Text style={styles.statusText}>Tap to equip</Text>
                  </View>
                ) : (
                  <View style={styles.statusPillLocked}>
                    <View style={[styles.coinDot, { backgroundColor: colors.coin }]} />
                    <Text style={styles.statusText}>{s.cost}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  intro: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.inkMuted,
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  card: {
    width: "47.5%",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "transparent",
    gap: spacing.sm,
    ...shadows.icon,
  },
  cardSelected: { borderColor: colors.ink },
  cardPressed: { backgroundColor: colors.board },
  preview: {
    flexDirection: "row",
    gap: 4,
    paddingVertical: spacing.md,
  },
  previewCell: { width: 22, height: 22, borderRadius: 7 },
  skinName: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.ink,
    fontWeight: "600",
  },
  statusPillSelected: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.ink,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  statusPillOwned: {
    backgroundColor: colors.board,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  statusPillLocked: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.board,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  statusText: {
    fontFamily: fonts.sans,
    fontWeight: "700",
    color: colors.ink,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  statusTextLight: {
    fontFamily: fonts.sans,
    fontWeight: "700",
    color: colors.inverse,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  coinDot: { width: 8, height: 8, borderRadius: 4 },
});
