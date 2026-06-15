// Game type definitions.

export type Cell = { x: number; y: number };

export type Direction = "up" | "down" | "left" | "right";

export type PowerUpKind = "speed" | "slow" | "double" | "shield";

export type Difficulty = "easy" | "medium" | "hard" | "expert";

export interface ActivePowerUp {
  kind: PowerUpKind;
  cell: Cell;
  expiresAt: number; // wall-clock ms after which the spawned item despawns if uneaten
}

export interface GameState {
  snake: Cell[]; // index 0 = head
  food: Cell;
  powerUp: ActivePowerUp | null;
  direction: Direction;
  nextDirection: Direction;
  score: number;
  coinsEarned: number;
  alive: boolean;
  paused: boolean;
  started: boolean; // false until first user input or grace timer fires
  shieldCharges: number;
  doubleUntil: number; // 0 = inactive, else ms timestamp
  speedMultiplier: number; // 1 default, >1 boost, <1 slow
  speedEffectUntil: number;
  foodEaten: number;
  powerupsCollected: number;
  revived: boolean; // true after using the one-shot continue this session
}

export interface Skin {
  id: string;
  name: string;
  color: string;
  cost: number;
  border?: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  target: number;
  reward: number;
  metric: "gamesPlayed" | "highestScore" | "totalFood" | "totalPowerups";
}

export interface MapVariant {
  id: string;
  name: string;
  description: string;
  obstacles: Cell[];
  spawn: Cell;
  initialDirection: Direction;
}
