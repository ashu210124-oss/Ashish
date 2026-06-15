// Top header with optional back button + title + right-side coin chip.
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radii, spacing } from "@/src/theme";

interface ScreenHeaderProps {
  title: string;
  coins?: number;
  showBack?: boolean;
  testIDPrefix?: string;
}

export function ScreenHeader({
  title,
  coins,
  showBack = true,
  testIDPrefix = "screen",
}: ScreenHeaderProps) {
  const router = useRouter();
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {showBack ? (
          <Pressable
            testID={`${testIDPrefix}-back-button`}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
            hitSlop={12}
          >
            <Ionicons name="chevron-back" size={22} color={colors.ink} />
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <View style={[styles.side, styles.sideRight]}>
        {typeof coins === "number" ? (
          <View style={styles.coinChip} testID={`${testIDPrefix}-coins-chip`}>
            <Ionicons name="ellipse" size={10} color={colors.coin} />
            <Text style={styles.coinText}>{coins}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  side: { width: 80, flexDirection: "row", alignItems: "center" },
  sideRight: { justifyContent: "flex-end" },
  back: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.board },
  title: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 26,
    color: colors.ink,
    textAlign: "center",
    letterSpacing: -0.4,
  },
  coinChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  coinText: {
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
  },
});
