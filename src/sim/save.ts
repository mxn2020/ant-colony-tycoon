import { applyOffline, ensureQuests, rollStreak } from "./meta";
import { createGame } from "./map";
import type { GameState } from "./types";
import { SAVE_VERSION } from "./types";

const KEY = "ant-colony-tycoon";

export function loadGame(now: number): GameState {
  const fresh = read();
  const state = fresh ?? createGame(now);
  if (fresh) {
    applyOffline(state, now);
  }
  ensureQuests(state, now);
  rollStreak(state, now);
  return state;
}

function read(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      return null;
    }
    const data = JSON.parse(raw) as Partial<GameState>;
    return migrate(data);
  } catch {
    return null;
  }
}

export function migrate(data: Partial<GameState>): GameState | null {
  if (data.version !== SAVE_VERSION) {
    return null;
  }
  if (!Array.isArray(data.cells) || !Array.isArray(data.rooms)) {
    return null;
  }
  return data as GameState;
}

export function saveGame(state: GameState): void {
  state.savedAt = Date.now();
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function clearGame(): void {
  localStorage.removeItem(KEY);
}
