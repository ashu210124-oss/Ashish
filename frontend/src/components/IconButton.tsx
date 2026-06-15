// Floating circular icon button used in HUD/nav rows.
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, ViewStyle } from "react-native";
import * as Haptics from "expo-haptics";

import { colors, radii, shadows } from "@/src/theme";

interface IconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  size?: number;
  color?: string;
  background?: string;
  testID?: string;
  style?: ViewStyle;
  haptic?: boolean;
}

export function IconButton({
  icon,
  onPress,
  size = 48,
  color = colors.ink,
  background = colors.surface,
  testID,
  style,
  haptic = true,
}: IconButtonProps) {
  return (
    <Pressable
      testID={testID}
      onPress={() => {
        if (haptic) void Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        {
          width: size,
          height: size,
          borderRadius: radii.pill,
          backgroundColor: background,
        },
        pressed && styles.pressed,
        style,
      ]}
    >
      <Ionicons name={icon} size={Math.round(size * 0.46)} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    alignItems: "center",
    justifyContent: "center",
    ...shadows.icon,
  },
  pressed: { backgroundColor: colors.board, transform: [{ scale: 0.96 }] },
});
