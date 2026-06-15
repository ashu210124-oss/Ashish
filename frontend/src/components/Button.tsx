// Premium primary/secondary button matching the minimal-modern design system.
import { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import * as Haptics from "expo-haptics";

import { colors, fonts, radii, shadows, spacing } from "@/src/theme";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost";
  size?: "lg" | "md";
  loading?: boolean;
  disabled?: boolean;
  leading?: ReactNode;
  testID?: string;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "lg",
  loading,
  disabled,
  leading,
  testID,
  style,
}: ButtonProps) {
  const isPrimary = variant === "primary";
  const isGhost = variant === "ghost";

  const handlePress = (): void => {
    if (disabled || loading) return;
    void Haptics.selectionAsync();
    onPress();
  };

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        size === "md" && styles.md,
        isPrimary && styles.primary,
        !isPrimary && !isGhost && styles.secondary,
        isGhost && styles.ghost,
        pressed && (isPrimary ? styles.primaryPressed : styles.secondaryPressed),
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.inverse : colors.ink} />
      ) : (
        <View style={styles.row}>
          {leading}
          <Text
            style={[
              styles.label,
              isPrimary && styles.labelPrimary,
              !isPrimary && styles.labelSecondary,
              isGhost && styles.labelGhost,
              size === "md" && styles.labelMd,
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md + 2,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
  },
  md: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 4,
    minHeight: 44,
  },
  primary: {
    backgroundColor: colors.accent,
    ...shadows.button,
  },
  primaryPressed: { backgroundColor: colors.accentPressed },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryPressed: { backgroundColor: colors.board },
  ghost: { backgroundColor: "transparent" },
  disabled: { opacity: 0.5 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  label: {
    fontFamily: fonts.sans,
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  labelMd: { fontSize: 15 },
  labelPrimary: { color: colors.inverse },
  labelSecondary: { color: colors.ink },
  labelGhost: { color: colors.ink },
});
