// Premium Snake gameplay screen.
//
// Architecture:
//   - Authoritative game state lives in `stateRef` (useRef) so the tick
//     function reads the *latest* state without React re-render races.
//   - A self-rescheduling setTimeout runs each tick at an interval derived
//     from difficulty + progressive speed + active power-up multiplier.
//   - After mutating stateRef, we copy a *shallow snapshot* into useState
//     to drive a render. Cells are absolutely positioned <View>s — there
//     are typically <50 of them so this is cheap.
//   - Swipe gestures (PanGesture from react-native-gesture-handler) and
//     an optional 4-button D-pad both feed into `setDirection(...)`.

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { runOnJS } from "react-native-reanimated";

import { Button } from "@/src/components/Button";
import { IconButton } from "@/src/components/IconButton";
import {
  ACHIEVEMENTS,
  COINS_PER_FOOD,
  COINS_PER_POWERUP,
  COLS,
  DIFFICULTY_TICK_MS,
  findMap,
  POINTS_PER_FOOD,
  POWERUP_DURATION_MS,
  POWERUP_EFFECT_MS,
  POWERUP_META,
  POWERUP_SPAWN_CHANCE_PER_TICK,
  PROGRESSIVE_SPEED,
  REVIVE_COST,
  ROWS,
  SKINS,
} from "@/src/game/constants";
import type {
  ActivePowerUp,
  Cell,
  Direction,
  GameState,
  MapVariant,
  PowerUpKind,
} from "@/src/game/types";
import { LEADERBOARD_MAX, todayKey, useProfile } from "@/src/state/profile";
import { colors, fonts, radii, shadows, spacing } from "@/src/theme";

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const POWERUP_KINDS: PowerUpKind[] = ["speed", "slow", "double", "shield"];

function makeInitialState(map: MapVariant): GameState {
  const head = map.spawn;
  const dir = map.initialDirection;
  // Build snake of length 3 trailing behind the head along the opposite axis.
  const dx = dir === "left" ? 1 : dir === "right" ? -1 : 0;
  const dy = dir === "up" ? 1 : dir === "down" ? -1 : 0;
  const snake: Cell[] = [
    { x: head.x, y: head.y },
    { x: head.x + dx, y: head.y + dy },
    { x: head.x + 2 * dx, y: head.y + 2 * dy },
  ];
  return {
    snake,
    food: randomEmptyCell(snake, null, map.obstacles),
    powerUp: null,
    direction: dir,
    nextDirection: dir,
    score: 0,
    coinsEarned: 0,
    alive: true,
    paused: false,
    started: false,
    shieldCharges: 0,
    doubleUntil: 0,
    speedMultiplier: 1,
    speedEffectUntil: 0,
    foodEaten: 0,
    powerupsCollected: 0,
    revived: false,
  };
}

function randomEmptyCell(snake: Cell[], food: Cell | null, obstacles: Cell[]): Cell {
  // Try random a bunch, then fall back to scanning. Snake is small so this
  // is fine; pathological cases (snake fills nearly the whole board) are
  // handled by the scan fallback.
  for (let i = 0; i < 80; i++) {
    const c = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
    if (!snake.some((s) => s.x === c.x && s.y === c.y) &&
        !(food && food.x === c.x && food.y === c.y) &&
        !obstacles.some((o) => o.x === c.x && o.y === c.y)) {
      return c;
    }
  }
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!snake.some((s) => s.x === x && s.y === y) &&
          !(food && food.x === x && food.y === y) &&
          !obstacles.some((o) => o.x === x && o.y === y)) {
        return { x, y };
      }
    }
  }
  return { x: 0, y: 0 };
}

export default function GameScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, update } = useProfile();
  const settings = profile.settings;
  const skin = useMemo(
    () => SKINS.find((s) => s.id === profile.selectedSkin) ?? SKINS[0],
    [profile.selectedSkin],
  );
  const map: MapVariant = useMemo(
    () => findMap(settings.mapVariant),
    [settings.mapVariant],
  );
  const obstacles = map.obstacles;

  // --- Board sizing --------------------------------------------------------
  // Fit the board into both width and height. Reserves vertical space for
  // HUD (~120) + D-pad (~220 if shown) + safe insets. Works on phones and
  // also tames the desktop web preview.
  const screen = Dimensions.get("window");
  const horizontalPadding = spacing.lg * 2;
  const reservedV =
    120 + (settings.swipeOnly ? 24 : 220) + insets.top + insets.bottom;
  const availW = screen.width - horizontalPadding;
  const availH = Math.max(280, screen.height - reservedV);
  const cellSize = Math.max(
    12,
    Math.floor(Math.min(availW / COLS, availH / ROWS)),
  );
  const boardW = cellSize * COLS;
  const boardH = cellSize * ROWS;

  // --- State ---------------------------------------------------------------
  const stateRef = useRef<GameState>(makeInitialState(map));
  const [view, setView] = useState<GameState>(stateRef.current);
  const tickHandle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finalizedRef = useRef(false); // ensure we update profile only once on death
  // Forward-ref to scheduleTick so setDirection can kick off the loop on the
  // very first input without recreating callbacks (avoids dependency cycles).
  const scheduleTickRef = useRef<() => void>(() => undefined);

  const haptic = useCallback(
    (style: "light" | "medium" | "heavy" | "success" | "error") => {
      if (!settings.vibrationOn) return;
      if (style === "success") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (style === "error") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } else {
        const map = {
          light: Haptics.ImpactFeedbackStyle.Light,
          medium: Haptics.ImpactFeedbackStyle.Medium,
          heavy: Haptics.ImpactFeedbackStyle.Heavy,
        } as const;
        void Haptics.impactAsync(map[style]);
      }
    },
    [settings.vibrationOn],
  );

  const setDirection = useCallback((dir: Direction) => {
    const s = stateRef.current;
    if (!s.alive || s.paused) return;
    if (!s.started) {
      s.started = true;
      s.nextDirection = dir;
      s.direction = dir;
      setView({ ...s });
      scheduleTickRef.current();
      return;
    }
    if (dir === OPPOSITE[s.direction]) return;
    if (dir === s.direction) return;
    s.nextDirection = dir;
  }, []);

  // --- Tick loop -----------------------------------------------------------
  const computeInterval = useCallback((): number => {
    const s = stateRef.current;
    const base = DIFFICULTY_TICK_MS[settings.difficulty];
    const step = Math.floor(s.foodEaten / PROGRESSIVE_SPEED.foodsPerStep);
    const progressive = Math.max(
      PROGRESSIVE_SPEED.minFactor,
      Math.pow(PROGRESSIVE_SPEED.factorPerStep, step),
    );
    return Math.max(35, (base * progressive) / s.speedMultiplier);
  }, [settings.difficulty]);

  const tick = useCallback(() => {
    const s = stateRef.current;
    if (!s.alive || s.paused || !s.started) return;

    const now = Date.now();

    // Expire timed effects.
    if (s.doubleUntil && now > s.doubleUntil) s.doubleUntil = 0;
    if (s.speedEffectUntil && now > s.speedEffectUntil) {
      s.speedEffectUntil = 0;
      s.speedMultiplier = 1;
    }
    // Despawn uneaten power-up.
    if (s.powerUp && now > s.powerUp.expiresAt) s.powerUp = null;

    // Apply queued direction.
    s.direction = s.nextDirection;

    // Compute new head.
    const head = s.snake[0];
    let nx = head.x;
    let ny = head.y;
    if (s.direction === "up") ny -= 1;
    else if (s.direction === "down") ny += 1;
    else if (s.direction === "left") nx -= 1;
    else nx += 1;

    // Wall collision.
    const wallHit = nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS;
    if (wallHit) {
      if (s.shieldCharges > 0) {
        s.shieldCharges -= 1;
        // Wrap to opposite edge instead of dying.
        if (nx < 0) nx = COLS - 1;
        else if (nx >= COLS) nx = 0;
        if (ny < 0) ny = ROWS - 1;
        else if (ny >= ROWS) ny = 0;
        haptic("medium");
      } else {
        s.alive = false;
        haptic("error");
        setView({ ...s });
        return;
      }
    }

    const newHead: Cell = { x: nx, y: ny };

    // Obstacle collision — treat same as a body hit: shield absorbs (no
    // movement this tick), otherwise game over.
    const obstacleHit = obstacles.some((o) => o.x === newHead.x && o.y === newHead.y);
    if (obstacleHit) {
      if (s.shieldCharges > 0) {
        s.shieldCharges -= 1;
        haptic("medium");
        setView({ ...s, snake: [...s.snake] });
        return;
      }
      s.alive = false;
      haptic("error");
      setView({ ...s });
      return;
    }

    // Determine if eating food now — to decide whether to drop the tail.
    const ateFood = s.food.x === newHead.x && s.food.y === newHead.y;
    const atePower =
      s.powerUp && s.powerUp.cell.x === newHead.x && s.powerUp.cell.y === newHead.y;

    // Body collision check — exclude the tail tip if we're not growing.
    const bodyToCheck = ateFood ? s.snake : s.snake.slice(0, -1);
    const bodyHit = bodyToCheck.some((c) => c.x === newHead.x && c.y === newHead.y);
    if (bodyHit) {
      if (s.shieldCharges > 0) {
        s.shieldCharges -= 1;
        haptic("medium");
        // Skip movement this tick — snake stays put.
        setView({ ...s, snake: [...s.snake] });
        return;
      }
      s.alive = false;
      haptic("error");
      setView({ ...s });
      return;
    }

    // Move snake.
    const newSnake = [newHead, ...s.snake];
    if (!ateFood) newSnake.pop();
    s.snake = newSnake;

    // Eat food.
    if (ateFood) {
      const points = POINTS_PER_FOOD * (s.doubleUntil ? 2 : 1);
      s.score += points;
      s.foodEaten += 1;
      s.coinsEarned += COINS_PER_FOOD;
      s.food = randomEmptyCell(newSnake, s.powerUp?.cell ?? null, obstacles);
      haptic("light");
    }

    // Eat power-up.
    if (atePower && s.powerUp) {
      applyPowerUp(s, s.powerUp.kind, now);
      s.coinsEarned += COINS_PER_POWERUP;
      s.powerupsCollected += 1;
      s.powerUp = null;
      haptic("success");
    }

    // Maybe spawn a new power-up.
    if (!s.powerUp && Math.random() < POWERUP_SPAWN_CHANCE_PER_TICK) {
      const kind = POWERUP_KINDS[Math.floor(Math.random() * POWERUP_KINDS.length)];
      s.powerUp = {
        kind,
        cell: randomEmptyCell(newSnake, s.food, obstacles),
        expiresAt: now + POWERUP_DURATION_MS,
      } as ActivePowerUp;
    }

    setView({ ...s, snake: newSnake });
  }, [haptic, obstacles]);

  const scheduleTick = useCallback(() => {
    if (tickHandle.current) clearTimeout(tickHandle.current);
    const s = stateRef.current;
    if (!s.alive || s.paused || !s.started) return;
    tickHandle.current = setTimeout(() => {
      tick();
      scheduleTick();
    }, computeInterval());
  }, [computeInterval, tick]);

  // Keep ref in sync so non-memoized callers (e.g. setDirection) can reach the
  // latest scheduleTick without dragging React deps around.
  scheduleTickRef.current = scheduleTick;

  // Start loop on mount; clear on unmount.
  useEffect(() => {
    scheduleTick();
    return () => {
      if (tickHandle.current) clearTimeout(tickHandle.current);
    };
    // scheduleTick reads from refs; depending on it would just restart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause when the screen loses focus, resume on return.
  useFocusEffect(
    useCallback(() => {
      const s = stateRef.current;
      if (s.alive && !s.paused) {
        scheduleTick();
      }
      return () => {
        if (tickHandle.current) clearTimeout(tickHandle.current);
      };
    }, [scheduleTick]),
  );

  // Finalize a game session — commit accumulated stats + auto-claim
  // achievements. Idempotent (guarded by finalizedRef). Called from the
  // explicit "Play Again" / "Home" actions, NOT from death itself, so that
  // a revive can extend the same session without double-counting.
  const finalize = useCallback(() => {
    if (finalizedRef.current) return;
    const s = stateRef.current;
    // No-op if the player never even started — avoid logging empty sessions.
    if (!s.started && s.score === 0 && s.foodEaten === 0) return;
    finalizedRef.current = true;

    update((p) => {
      const newStats = {
        gamesPlayed: p.stats.gamesPlayed + 1,
        totalScore: p.stats.totalScore + s.score,
        highestScore: Math.max(p.stats.highestScore, s.score),
        totalFood: p.stats.totalFood + s.foodEaten,
        totalPowerups: p.stats.totalPowerups + s.powerupsCollected,
        totalCoinsEarned: p.stats.totalCoinsEarned + s.coinsEarned,
      };
      const newlyClaimed: string[] = [];
      let coinBonus = 0;
      ACHIEVEMENTS.forEach((a) => {
        if (p.achievementsClaimed.includes(a.id)) return;
        const value = newStats[a.metric];
        if (value >= a.target) {
          newlyClaimed.push(a.id);
          coinBonus += a.reward;
        }
      });
      // Splice this run into the local Top-N leaderboard (only if > 0).
      let newLeaderboard = p.leaderboard;
      if (s.score > 0) {
        newLeaderboard = [...p.leaderboard, { score: s.score, date: todayKey() }]
          .sort((a, b) => b.score - a.score)
          .slice(0, LEADERBOARD_MAX);
      }
      return {
        ...p,
        coins: p.coins + s.coinsEarned + coinBonus,
        stats: { ...newStats, totalCoinsEarned: newStats.totalCoinsEarned + coinBonus },
        achievementsClaimed: [...p.achievementsClaimed, ...newlyClaimed],
        leaderboard: newLeaderboard,
      };
    });
  }, [update]);

  // --- Controls ------------------------------------------------------------
  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(15)
        .onEnd((e) => {
          const { translationX: dx, translationY: dy } = e;
          if (Math.abs(dx) > Math.abs(dy)) {
            runOnJS(setDirection)(dx > 0 ? "right" : "left");
          } else {
            runOnJS(setDirection)(dy > 0 ? "down" : "up");
          }
        }),
    [setDirection],
  );

  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (!s.alive) return;
    s.paused = !s.paused;
    setView({ ...s });
    if (!s.paused) scheduleTick();
    else if (tickHandle.current) clearTimeout(tickHandle.current);
  }, [scheduleTick]);

  const restart = useCallback(() => {
    if (tickHandle.current) clearTimeout(tickHandle.current);
    finalize();
    stateRef.current = makeInitialState(map);
    finalizedRef.current = false;
    setView(stateRef.current);
    scheduleTick();
  }, [scheduleTick, finalize, map]);

  const goHome = useCallback(() => {
    if (tickHandle.current) clearTimeout(tickHandle.current);
    finalize();
    router.replace("/");
  }, [router, finalize]);

  // One-shot revive — costs REVIVE_COST coins, granted at most once per
  // session and only when the player can afford it. Does NOT commit the
  // current session's stats; play continues until the next death.
  const revive = useCallback(() => {
    const s = stateRef.current;
    if (s.alive || s.revived) return;
    if (profile.coins < REVIVE_COST) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    update((p) => ({ ...p, coins: p.coins - REVIVE_COST }));
    s.alive = true;
    s.revived = true;
    s.started = false; // wait for next input so player can reorient
    s.shieldCharges += 1; // a small grace gift
    setView({ ...s });
  }, [profile.coins, update]);

  // --- Render --------------------------------------------------------------
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      {/* HUD */}
      <View style={styles.hud}>
        <View style={styles.hudSide}>
          <Text style={styles.hudLabel}>SCORE</Text>
          <Text style={styles.hudScore} testID="game-score">
            {view.score}
          </Text>
        </View>

        <View style={styles.hudCenter}>
          {renderActiveBadges(view)}
        </View>

        <View style={[styles.hudSide, styles.hudSideRight]}>
          <IconButton
            testID="game-pause-button"
            icon={view.paused ? "play" : "pause"}
            onPress={togglePause}
            size={44}
          />
        </View>
      </View>

      {/* Board */}
      <View style={styles.boardWrap}>
        <GestureDetector gesture={panGesture}>
          <View
            testID="game-board"
            style={[
              styles.board,
              { width: boardW, height: boardH },
            ]}
          >
            {/* Grid lines (subtle) */}
            <GridOverlay cellSize={cellSize} />

            {/* Obstacles (map-specific) */}
            {obstacles.map((o, i) => (
              <View
                key={`obs-${o.x}-${o.y}-${i}`}
                style={[
                  styles.obstacle,
                  {
                    left: o.x * cellSize + cellSize * 0.06,
                    top: o.y * cellSize + cellSize * 0.06,
                    width: cellSize * 0.88,
                    height: cellSize * 0.88,
                    borderRadius: cellSize * 0.2,
                  },
                ]}
              />
            ))}

            {/* Food */}
            <View
              style={[
                styles.food,
                {
                  left: view.food.x * cellSize + cellSize * 0.18,
                  top: view.food.y * cellSize + cellSize * 0.18,
                  width: cellSize * 0.64,
                  height: cellSize * 0.64,
                  borderRadius: cellSize * 0.32,
                },
              ]}
            />

            {/* Power-up */}
            {view.powerUp ? (
              <View
                style={[
                  styles.powerCell,
                  {
                    left: view.powerUp.cell.x * cellSize + cellSize * 0.12,
                    top: view.powerUp.cell.y * cellSize + cellSize * 0.12,
                    width: cellSize * 0.76,
                    height: cellSize * 0.76,
                    backgroundColor: POWERUP_META[view.powerUp.kind].color,
                    borderRadius: cellSize * 0.22,
                  },
                ]}
              >
                <Ionicons
                  name={POWERUP_META[view.powerUp.kind].icon as keyof typeof Ionicons.glyphMap}
                  size={cellSize * 0.48}
                  color={colors.inverse}
                />
              </View>
            ) : null}

            {/* Snake */}
            {view.snake.map((seg, i) => {
              const isHead = i === 0;
              return (
                <View
                  key={`${seg.x}-${seg.y}-${i}`}
                  style={[
                    styles.snakeSeg,
                    {
                      left: seg.x * cellSize + cellSize * 0.08,
                      top: seg.y * cellSize + cellSize * 0.08,
                      width: cellSize * 0.84,
                      height: cellSize * 0.84,
                      backgroundColor: skin.color,
                      borderRadius: cellSize * (isHead ? 0.36 : 0.3),
                      borderWidth: skin.border ? 1.5 : 0,
                      borderColor: skin.border ?? "transparent",
                      opacity: isHead ? 1 : Math.max(0.55, 1 - i * 0.018),
                      ...(isHead ? shadowForHead : null),
                    },
                  ]}
                />
              );
            })}

            {/* Shield aura on head */}
            {view.shieldCharges > 0 && view.alive ? (
              <View
                pointerEvents="none"
                style={[
                  styles.shieldAura,
                  {
                    left: view.snake[0].x * cellSize - 2,
                    top: view.snake[0].y * cellSize - 2,
                    width: cellSize + 4,
                    height: cellSize + 4,
                    borderRadius: cellSize,
                  },
                ]}
              />
            ) : null}

            {/* Ready overlay — shown until first direction input */}
            {!view.started && view.alive ? (
              <View pointerEvents="none" style={styles.readyOverlay} testID="game-ready-overlay">
                <Text style={styles.readyTitle}>Ready</Text>
                <Text style={styles.readyBody}>Swipe or tap a direction to begin.</Text>
              </View>
            ) : null}
          </View>
        </GestureDetector>
      </View>

      {/* D-Pad */}
      {!settings.swipeOnly ? (
        <View
          style={[
            styles.dpadWrap,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <DPad onPress={setDirection} />
        </View>
      ) : (
        <View style={{ paddingBottom: Math.max(insets.bottom, 16) }} />
      )}

      {/* Pause overlay */}
      <Modal visible={view.paused && view.alive} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.overlayCard} testID="pause-overlay">
            <Text style={styles.overlayTitle}>Paused</Text>
            <Text style={styles.overlayBody}>Take a breath.</Text>
            <Button testID="pause-resume-button" label="Resume" onPress={togglePause} />
            <Button
              testID="pause-restart-button"
              label="Restart"
              variant="secondary"
              onPress={restart}
            />
            <Pressable onPress={goHome} testID="pause-home-button">
              <Text style={styles.overlayLink}>Quit to menu</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Game-over overlay */}
      <Modal visible={!view.alive} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.overlayCard} testID="game-over-overlay">
            <Text style={styles.overlayEyebrow}>GAME OVER</Text>
            <Text style={styles.overlayScore} testID="game-over-final-score">
              {view.score}
            </Text>
            {view.score > 0 && view.score >= profile.stats.highestScore ? (
              <View style={styles.hsBadge} testID="game-over-highscore-badge">
                <Ionicons name="star" size={14} color={colors.inverse} />
                <Text style={styles.hsBadgeText}>New High Score</Text>
              </View>
            ) : null}
            <View style={styles.coinRow}>
              <View style={[styles.coinDot, { backgroundColor: colors.coin }]} />
              <Text style={styles.coinRowText}>+{view.coinsEarned} coins</Text>
            </View>
            {!view.revived && profile.coins >= REVIVE_COST ? (
              <Button
                testID="game-over-revive-button"
                label={`Continue · ${REVIVE_COST} coins`}
                onPress={revive}
                leading={
                  <Ionicons name="refresh" size={18} color={colors.inverse} />
                }
              />
            ) : null}
            <Button
              testID="game-over-restart-button"
              label="Play Again"
              variant={!view.revived && profile.coins >= REVIVE_COST ? "secondary" : "primary"}
              onPress={restart}
            />
            <Pressable onPress={goHome} testID="game-over-home-button">
              <Text style={styles.overlayLink}>Quit to menu</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function applyPowerUp(s: GameState, kind: PowerUpKind, now: number): void {
  if (kind === "speed") {
    s.speedMultiplier = 1.6;
    s.speedEffectUntil = now + POWERUP_EFFECT_MS;
  } else if (kind === "slow") {
    s.speedMultiplier = 0.6;
    s.speedEffectUntil = now + POWERUP_EFFECT_MS;
  } else if (kind === "double") {
    s.doubleUntil = now + POWERUP_EFFECT_MS + 2000;
  } else if (kind === "shield") {
    s.shieldCharges += 1;
  }
}

function renderActiveBadges(s: GameState) {
  const now = Date.now();
  const items: { key: string; label: string; color: string }[] = [];
  if (s.doubleUntil && now < s.doubleUntil) {
    items.push({ key: "double", label: "2×", color: POWERUP_META.double.color });
  }
  if (s.speedEffectUntil && now < s.speedEffectUntil) {
    if (s.speedMultiplier > 1) {
      items.push({ key: "speed", label: "Fast", color: POWERUP_META.speed.color });
    } else if (s.speedMultiplier < 1) {
      items.push({ key: "slow", label: "Slow", color: POWERUP_META.slow.color });
    }
  }
  if (s.shieldCharges > 0) {
    items.push({
      key: "shield",
      label: `Shield ×${s.shieldCharges}`,
      color: POWERUP_META.shield.color,
    });
  }
  if (!items.length) return null;
  return (
    <View style={badgeStyles.row}>
      {items.map((it) => (
        <View
          key={it.key}
          style={[badgeStyles.pill, { backgroundColor: it.color }]}
        >
          <Text style={badgeStyles.text}>{it.label}</Text>
        </View>
      ))}
    </View>
  );
}

function GridOverlay({ cellSize }: { cellSize: number }) {
  const lines: React.ReactNode[] = [];
  for (let i = 1; i < COLS; i++) {
    lines.push(
      <View
        key={`v-${i}`}
        style={[styles.gridLine, { left: i * cellSize, top: 0, bottom: 0, width: 1 }]}
      />,
    );
  }
  for (let j = 1; j < ROWS; j++) {
    lines.push(
      <View
        key={`h-${j}`}
        style={[styles.gridLine, { top: j * cellSize, left: 0, right: 0, height: 1 }]}
      />,
    );
  }
  return <>{lines}</>;
}

function DPad({ onPress }: { onPress: (d: Direction) => void }) {
  return (
    <View style={dpadStyles.grid}>
      <View style={dpadStyles.spacer} />
      <Pressable
        testID="dpad-up-button"
        onPress={() => onPress("up")}
        style={({ pressed }) => [dpadStyles.btn, pressed && dpadStyles.pressed]}
        hitSlop={8}
      >
        <Ionicons name="chevron-up" size={26} color={colors.ink} />
      </Pressable>
      <View style={dpadStyles.spacer} />

      <Pressable
        testID="dpad-left-button"
        onPress={() => onPress("left")}
        style={({ pressed }) => [dpadStyles.btn, pressed && dpadStyles.pressed]}
        hitSlop={8}
      >
        <Ionicons name="chevron-back" size={26} color={colors.ink} />
      </Pressable>
      <View style={dpadStyles.spacer} />
      <Pressable
        testID="dpad-right-button"
        onPress={() => onPress("right")}
        style={({ pressed }) => [dpadStyles.btn, pressed && dpadStyles.pressed]}
        hitSlop={8}
      >
        <Ionicons name="chevron-forward" size={26} color={colors.ink} />
      </Pressable>

      <View style={dpadStyles.spacer} />
      <Pressable
        testID="dpad-down-button"
        onPress={() => onPress("down")}
        style={({ pressed }) => [dpadStyles.btn, pressed && dpadStyles.pressed]}
        hitSlop={8}
      >
        <Ionicons name="chevron-down" size={26} color={colors.ink} />
      </Pressable>
      <View style={dpadStyles.spacer} />
    </View>
  );
}

const shadowForHead = Platform.select({
  ios: {
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  android: { elevation: 3 },
}) as object;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  hud: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  hudSide: { width: 88 },
  hudSideRight: { alignItems: "flex-end" },
  hudCenter: { flex: 1, alignItems: "center" },
  hudLabel: {
    fontFamily: fonts.sans,
    fontSize: 10,
    color: colors.inkMuted,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  hudScore: {
    fontFamily: fonts.display,
    fontSize: 36,
    color: colors.ink,
    fontWeight: "700",
    lineHeight: 40,
    letterSpacing: -1,
  },
  boardWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  board: {
    backgroundColor: colors.board,
    borderRadius: radii.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    position: "relative",
    ...shadows.card,
  },
  gridLine: {
    position: "absolute",
    backgroundColor: colors.grid,
  },
  snakeSeg: {
    position: "absolute",
  },
  obstacle: {
    position: "absolute",
    backgroundColor: "rgba(28, 28, 30, 0.78)",
  },
  food: {
    position: "absolute",
    backgroundColor: colors.food,
  },
  powerCell: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  shieldAura: {
    position: "absolute",
    borderWidth: 2,
    borderColor: POWERUP_META.shield.color,
  },
  readyOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(249, 248, 246, 0.78)",
    gap: spacing.sm,
  },
  readyTitle: {
    fontFamily: fonts.display,
    fontSize: 44,
    color: colors.ink,
    fontWeight: "700",
    letterSpacing: -1.5,
  },
  readyBody: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.inkMuted,
    paddingHorizontal: spacing.lg,
    textAlign: "center",
  },
  dpadWrap: {
    alignItems: "center",
    paddingTop: spacing.md,
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  overlayCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
    alignItems: "stretch",
    ...shadows.card,
  },
  overlayTitle: {
    fontFamily: fonts.display,
    fontSize: 40,
    color: colors.ink,
    textAlign: "center",
    fontWeight: "700",
  },
  overlayBody: {
    fontFamily: fonts.sans,
    color: colors.inkMuted,
    fontSize: 15,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  overlayEyebrow: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: "700",
    color: colors.inkMuted,
    letterSpacing: 2,
    textAlign: "center",
  },
  overlayScore: {
    fontFamily: fonts.display,
    fontSize: 72,
    color: colors.ink,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: -2,
  },
  overlayLink: {
    fontFamily: fonts.sans,
    color: colors.inkMuted,
    fontSize: 14,
    textAlign: "center",
    marginTop: spacing.sm,
    textDecorationLine: "underline",
  },
  hsBadge: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
  },
  hsBadgeText: {
    color: colors.inverse,
    fontFamily: fonts.sans,
    fontWeight: "700",
    fontSize: 12,
    letterSpacing: 0.4,
  },
  coinRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  coinRowText: {
    fontFamily: fonts.sans,
    fontWeight: "700",
    color: colors.ink,
    fontSize: 18,
  },
  coinDot: { width: 12, height: 12, borderRadius: 6 },
});

const badgeStyles = StyleSheet.create({
  row: { flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "center" },
  pill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  text: {
    color: colors.inverse,
    fontSize: 11,
    fontWeight: "700",
    fontFamily: fonts.sans,
    letterSpacing: 0.4,
  },
});

const dpadStyles = StyleSheet.create({
  grid: {
    width: 64 * 3 + 12,
    height: 64 * 3 + 12,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignContent: "space-between",
  },
  spacer: { width: 64, height: 64 },
  btn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.icon,
  },
  pressed: { backgroundColor: colors.board, transform: [{ scale: 0.94 }] },
});
