// Design tokens for the Premium Snake game. Source of truth: /app/design_guidelines.json.
import { Platform } from "react-native";

export const colors = {
  bg: "#F9F8F6",
  surface: "#FFFFFF",
  overlay: "rgba(28, 28, 30, 0.45)",
  ink: "#1C1C1E",
  inkMuted: "#8E8E93",
  inkSoft: "#C7C7CC",
  inverse: "#FFFFFF",
  accent: "#D86B52",
  accentPressed: "#C05B44",
  coin: "#DFA05B",
  board: "#F4F3F0",
  grid: "rgba(28, 28, 30, 0.045)",
  border: "rgba(28, 28, 30, 0.08)",
  snake: "#6B7F72",
  food: "#D86B52",
  shadow: "rgba(0, 0, 0, 0.06)",
  shadowStrong: "rgba(0, 0, 0, 0.12)",
  powerSpeed: "#DFA05B",
  powerSlow: "#8CA0B3",
  powerDouble: "#B08B69",
  powerShield: "#9EABAA",
};

export const fonts = {
  // System defaults — minimal modern aesthetic via hierarchy, not custom faces.
  display: Platform.select({ ios: "Georgia", android: "serif", default: "serif" }) as string,
  sans: Platform.select({ ios: "System", android: "sans-serif", default: "System" }) as string,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

export const radii = {
  sm: 8,
  md: 16,
  lg: 24,
  pill: 9999,
};

export const shadows = {
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 4,
  },
  button: {
    shadowColor: "#D86B52",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  icon: {
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
};
