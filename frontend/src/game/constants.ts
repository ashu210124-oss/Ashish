// Static game configuration: board size, skins, power-ups, achievements, difficulty.
import type { Achievement, Cell, Difficulty, Direction, MapVariant, PowerUpKind, Skin } from "./types";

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

// --- Board variants ---------------------------------------------------------
// Each map defines obstacle cells, a safe initial snake-head position, and an
// initial direction that won't immediately drive into an obstacle. Cell
// coordinates are in the same grid space as the snake (0 <= x < COLS,
// 0 <= y < ROWS).

// Helper: build a rectangular obstacle from (x0,y0) inclusive to (x1,y1) inclusive.
function rect(x0: number, y0: number, x1: number, y1: number): Cell[] {
  const out: Cell[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) out.push({ x, y });
  }
  return out;
}

export const MAPS: MapVariant[] = [
  {
    id: "open",
    name: "Open",
    description: "Classic — wide arena, no obstacles.",
    obstacles: [],
    spawn: { x: 7, y: 11 },
    initialDirection: "right",
  },
  {
    id: "pillars",
    name: "Pillars",
    description: "Four 2×2 pillars near each corner.",
    obstacles: [
      ...rect(3, 3, 4, 4),
      ...rect(10, 3, 11, 4),
      ...rect(3, 17, 4, 18),
      ...rect(10, 17, 11, 18),
    ],
    spawn: { x: 7, y: 11 },
    initialDirection: "right",
  },
  {
    id: "cross",
    name: "Cross",
    description: "A plus-shaped obstacle in the center.",
    obstacles: [
      // vertical bar of the plus
      { x: 7, y: 9 },
      { x: 7, y: 10 },
      { x: 7, y: 12 },
      { x: 7, y: 13 },
      // horizontal bar of the plus
      { x: 5, y: 11 },
      { x: 6, y: 11 },
      { x: 7, y: 11 },
      { x: 8, y: 11 },
      { x: 9, y: 11 },
    ],
    spawn: { x: 2, y: 5 },
    initialDirection: "right",
  },
  {
    id: "tunnel",
    name: "Tunnel",
    description: "Two walls form a narrow tunnel through the middle.",
    obstacles: [
      // upper wall (gap in the middle, cols 6..8)
      ...rect(0, 7, 5, 7),
      ...rect(9, 7, 14, 7),
      // lower wall (gap in the middle, cols 6..8)
      ...rect(0, 14, 5, 14),
      ...rect(9, 14, 14, 14),
    ],
    spawn: { x: 7, y: 11 },
    initialDirection: "right",
  },
];

export const DEFAULT_MAP_ID = "open";

export function findMap(id: string): MapVariant {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}
