# Snake — Premium Mobile Game (PRD)

## Overview
A polished, offline, single-player Snake game built with Expo (React Native, expo-router). Minimal-modern aesthetic (off-white surface, terracotta accent, deep ink text, soft serif display + clean sans body) — no neon, no pixel art.

All player state is local (AsyncStorage via `@/src/utils/storage`). No backend, no auth, no networking, no third-party SDKs.

## Screens (file-based routes under `/app/frontend/app`)
- `/`              Home — title, high score, Play CTA, daily reward chip, menu icons
- `/game`          Gameplay — board, HUD, swipe + D-pad controls, pause overlay, game-over overlay, "Ready" grace overlay
- `/shop`          Skin shop — 8 unlockable snake skins
- `/achievements`  7 progress-tracked achievements with auto-claimed coin rewards
- `/stats`         Bento grid of player metrics
- `/settings`      Toggles + difficulty segmented control

## Gameplay
- 15 × 22 cell grid, board scales to fit viewport on both axes
- Self-rescheduling `setTimeout` tick (50–200ms based on difficulty + progressive speed)
- Four difficulty levels: Easy (200ms) → Medium (140) → Hard (100) → Expert (70)
- Progressive speedup every 5 foods (×0.92 factor, min 0.55)
- Snake never spawns inside itself; food/power-ups never overlap snake or obstacles
- Body / obstacle / wall collisions all death-by-default; shield charges absorb any single collision
- Reverse-direction is blocked
- Grace period: snake waits for first input before moving (no instant deaths)

## Maps (selectable from Home chip row)
| ID | Layout |
|---|---|
| **open**    | Classic, no obstacles |
| **pillars** | Four 2×2 pillars near each corner |
| **cross**   | Plus-shaped obstacle in the center (spawn shifted to top-left) |
| **tunnel**  | Two horizontal walls forming a 3-cell-wide central tunnel |

Each `MapVariant` defines obstacle cells, a safe head spawn, and an initial direction. `randomEmptyCell` excludes obstacles when placing food / power-ups. The selected map persists on `profile.settings.mapVariant` and applies to every game until changed.

## Power-ups (random ~1.2 % per tick spawn; despawn after 6.5 s)
- **Speed**   ×1.6 tick rate for 6 s
- **Slow**    ×0.6 tick rate for 6 s
- **Double**  2× points for 8 s
- **Shield**  +1 absorb charge (wall hit wraps; body hit skips tick)

## Continue / Revive
- One-shot per session, costs **25 coins** (`REVIVE_COST` in `src/game/constants.ts`)
- Only shown on the game-over overlay when `coins >= 25` and the player hasn't revived this session
- On revive: deducts coins, restores `alive`, returns to "Ready" so the player can re-orient, grants a free Shield charge as a soft landing
- Stats are committed only on "Play Again" / "Quit to menu" — revives never double-count

## Motion
- Reanimated layout entrances on Home: title block, CTA, and staggered menu icons
- Coin chip uses a sequence scale-pulse any time the player's coin balance changes
- Game-over / pause modals fade in via the native Modal animation

## Economy & Persistence
- 1 coin per food, 5 coins per power-up, achievement rewards 20–150 coins
- Daily reward: +50 coins, once per calendar day (`YYYY-MM-DD` key)
- 8 skins, prices 0–600 coins; default Sage equipped on first run
- Persisted profile shape (see `src/state/profile.ts`):
  - `coins`, `selectedSkin`, `ownedSkins[]`, `achievementsClaimed[]`, `dailyRewardLast`
  - `stats { gamesPlayed, totalScore, highestScore, totalFood, totalPowerups, totalCoinsEarned }`
  - `settings { soundOn, musicOn, vibrationOn, difficulty, swipeOnly }`

## Achievements (auto-claimed on game end)
| ID | Target | Reward |
|---|---|---|
| first_game     | 1 game played       | 20  |
| score_50       | 50  score (single)  | 30  |
| score_150      | 150 score (single)  | 60  |
| score_300      | 300 score (single)  | 120 |
| food_100       | 100 food total      | 80  |
| powerup_25     | 25 power-ups total  | 100 |
| veteran        | 50 games played     | 150 |

## Local Leaderboard (Top 10)
- Persisted on `profile.leaderboard` as `{ score, date: 'YYYY-MM-DD' }[]`
- Updated when a session is finalized (Play Again / Quit), only if `score > 0`
- Sorted descending, capped at `LEADERBOARD_MAX = 10`
- Surfaced on the Stats screen with rank bubble (#1 in accent), score in display type, date in `MMM DD`
- Empty state: trophy icon + "No runs logged yet" copy

## Controls
- Pan gesture (react-native-gesture-handler) — any swipe over the board
- Optional 4-button D-pad (hidden via "Hide on-screen D-pad" setting)
- Pause button in top-right HUD
- Haptics (expo-haptics) on food eaten / collision / button press, gated by `vibrationOn`

## Audio
- Settings expose Sound effects + Background music toggles
- **No audio files are bundled in this iteration**; toggles persist preference for when assets are added later. Footnote on Settings screen explains this.

## Tech Stack
- Expo SDK 54, React Native 0.81, React 19, expo-router 6
- `react-native-gesture-handler`, `expo-haptics`, `@expo/vector-icons`
- AsyncStorage via existing `@/src/utils/storage` helper
- No new npm dependencies were added

## Out of Scope (for current iteration)
- AdMob / IAP — explicitly skipped per user choice; can be plugged in later for production Android build
- Audio playback (settings wired, no sound bundles)
- Server-backed leaderboard
- Multiplayer
