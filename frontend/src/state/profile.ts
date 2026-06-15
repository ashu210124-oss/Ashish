// Player profile + settings persisted via @/src/utils/storage (AsyncStorage).
// The profile is loaded once at app boot through useProfile() and updates are
// immediately mirrored back to disk; every screen subscribes to a shared
// in-memory store so coins/skins update across screens without prop drilling.

import { useCallback, useEffect, useSyncExternalStore } from "react";

import { storage } from "@/src/utils/storage";

import type { Difficulty } from "@/src/game/types";

const PROFILE_KEY = "snake.profile.v1";

export interface Settings {
  soundOn: boolean;
  musicOn: boolean;
  vibrationOn: boolean;
  difficulty: Difficulty;
  swipeOnly: boolean; // if true, hide D-pad
  mapVariant: string; // id of MapVariant from constants.MAPS
}

export interface Stats {
  gamesPlayed: number;
  totalScore: number;
  highestScore: number;
  totalFood: number;
  totalPowerups: number;
  totalCoinsEarned: number;
}

export interface LeaderboardEntry {
  score: number;
  date: string; // ISO date "YYYY-MM-DD"
}

export const LEADERBOARD_MAX = 10;

export interface Profile {
  coins: number;
  selectedSkin: string;
  ownedSkins: string[];
  stats: Stats;
  achievementsClaimed: string[];
  dailyRewardLast: string | null; // ISO date "YYYY-MM-DD"
  leaderboard: LeaderboardEntry[]; // sorted desc by score, length <= LEADERBOARD_MAX
  settings: Settings;
}

const DEFAULT_PROFILE: Profile = {
  coins: 0,
  selectedSkin: "default",
  ownedSkins: ["default"],
  stats: {
    gamesPlayed: 0,
    totalScore: 0,
    highestScore: 0,
    totalFood: 0,
    totalPowerups: 0,
    totalCoinsEarned: 0,
  },
  achievementsClaimed: [],
  dailyRewardLast: null,
  leaderboard: [],
  settings: {
    soundOn: true,
    musicOn: true,
    vibrationOn: true,
    difficulty: "medium",
    swipeOnly: false,
    mapVariant: "open",
  },
};

// --- Shared in-memory store -------------------------------------------------

type Listener = () => void;
let current: Profile = DEFAULT_PROFILE;
let hydrated = false;
const listeners = new Set<Listener>();

function emit(): void {
  listeners.forEach((l) => l());
}

function persist(next: Profile): void {
  current = next;
  void storage.setItem(PROFILE_KEY, JSON.stringify(next));
  emit();
}

async function hydrate(): Promise<void> {
  if (hydrated) return;
  hydrated = true;
  const raw = await storage.getItem(PROFILE_KEY, "");
  if (raw && typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as Partial<Profile>;
      current = {
        ...DEFAULT_PROFILE,
        ...parsed,
        stats: { ...DEFAULT_PROFILE.stats, ...(parsed.stats ?? {}) },
        settings: { ...DEFAULT_PROFILE.settings, ...(parsed.settings ?? {}) },
        ownedSkins: parsed.ownedSkins ?? DEFAULT_PROFILE.ownedSkins,
        achievementsClaimed:
          parsed.achievementsClaimed ?? DEFAULT_PROFILE.achievementsClaimed,
        leaderboard: parsed.leaderboard ?? DEFAULT_PROFILE.leaderboard,
      };
    } catch {
      current = DEFAULT_PROFILE;
    }
  }
  emit();
}

// --- Public hook ------------------------------------------------------------

export function useProfile(): {
  profile: Profile;
  hydrated: boolean;
  update: (mutator: (p: Profile) => Profile) => void;
} {
  const subscribe = useCallback((listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  const getSnapshot = useCallback(() => current, []);
  const profile = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    void hydrate();
  }, []);

  const update = useCallback((mutator: (p: Profile) => Profile) => {
    persist(mutator(current));
  }, []);

  return { profile, hydrated, update };
}

// Today key in "YYYY-MM-DD" — used for daily reward gating.
export function todayKey(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
