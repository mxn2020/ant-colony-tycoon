import { applyOffline, ensureQuests, rollStreak } from "./meta";
import { createGame } from "./map";
import type { GameState } from "./types";
import { local, type Store } from "../platform/types";
import { SAVE_VERSION } from "./types";

const KEY = "ant-colony-tycoon";
/** Where the save lives: the browser, or the player's account on the site. Set once the site is ready. */
let store: Store = local;
export const useStore = (s: Store): void => { store = s; };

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
    const raw = store.get(KEY);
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
  store.set(KEY, JSON.stringify(state));
}

export function clearGame(): void {
  store.remove(KEY);
}
