// Static game configuration: board size, skins, power-ups, achievements, difficulty.
import type { Achievement, Difficulty, PowerUpKind, Skin } from "./types";

export const COLS = 15;
export const ROWS = 22;

export const DAILY_REWARD_COINS = 50;

// Base tick interval in ms (lower = faster). Modulated at runtime by power-ups.
export const DIFFICULTY_TICK_MS: Record<Difficulty, number> = {
  easy: 200,
  medium: 140,
  hard: 100,
  expert: 70,
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
};

// Progressive speed: every N foods eaten, tick interval reduces by this factor (multiplied).
export const PROGRESSIVE_SPEED = {
  foodsPerStep: 5,
  factorPerStep: 0.92, // 8% faster per step
  minFactor: 0.55, // floor
};

export const POINTS_PER_FOOD = 10;
export const COINS_PER_FOOD = 1;
export const COINS_PER_POWERUP = 5;

// Coin-based one-shot revive on game over.
export const REVIVE_COST = 25;

// Power-up tuning.
export const POWERUP_DURATION_MS = 6500; // how long the item stays on the board if uneaten
export const POWERUP_SPAWN_CHANCE_PER_TICK = 0.012; // ~1.2% per tick
export const POWERUP_EFFECT_MS = 6000;

export const POWERUP_META: Record<PowerUpKind, { label: string; color: string; icon: string }> = {
  speed: { label: "Speed", color: "#DFA05B", icon: "flash-outline" },
  slow: { label: "Slow", color: "#8CA0B3", icon: "hourglass-outline" },
  double: { label: "2x", color: "#B08B69", icon: "star-outline" },
  shield: { label: "Shield", color: "#9EABAA", icon: "shield-outline" },
};

export const SKINS: Skin[] = [
  { id: "default", name: "Sage", color: "#6B7F72", cost: 0 },
  { id: "ink", name: "Obsidian", color: "#1C1C1E", cost: 100 },
  { id: "terra", name: "Terracotta", color: "#D86B52", cost: 300 },
  { id: "gold", name: "Aurelia", color: "#DFA05B", cost: 500 },
  { id: "ghost", name: "Ghost", color: "rgba(28,28,30,0.18)", border: "#1C1C1E", cost: 250 },
  { id: "ocean", name: "Tidal", color: "#5C7B8A", cost: 400 },
  { id: "rose", name: "Petal", color: "#C58A8A", cost: 350 },
  { id: "noir", name: "Eclipse", color: "#3A3A3D", cost: 600 },
];

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first_game",
    title: "First Slither",
    description: "Play your first game.",
    target: 1,
    reward: 20,
    metric: "gamesPlayed",
  },
  {
    id: "score_50",
    title: "Getting Warm",
    description: "Reach a score of 50 in a single game.",
    target: 50,
    reward: 30,
    metric: "highestScore",
  },
  {
    id: "score_150",
    title: "On a Roll",
    description: "Reach a score of 150 in a single game.",
    target: 150,
    reward: 60,
    metric: "highestScore",
  },
  {
    id: "score_300",
    title: "Serpent King",
    description: "Reach a score of 300 in a single game.",
    target: 300,
    reward: 120,
    metric: "highestScore",
  },
  {
    id: "food_100",
    title: "Hungry",
    description: "Eat 100 pieces of food in total.",
    target: 100,
    reward: 80,
    metric: "totalFood",
  },
  {
    id: "powerup_25",
    title: "Power Hungry",
    description: "Collect 25 power-ups.",
    target: 25,
    reward: 100,
    metric: "totalPowerups",
  },
  {
    id: "veteran",
    title: "Veteran",
    description: "Play 50 games.",
    target: 50,
    reward: 150,
    metric: "gamesPlayed",
  },
];
