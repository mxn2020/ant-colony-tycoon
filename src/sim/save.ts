import { applyOffline, ensureQuests, rollStreak } from "./meta";
import { createGame } from "./map";
import type { GameState } from "./types";
import { local, type Store } from "../platform/types";
import { ANT_TYPES, SAVE_VERSION, type AntType } from "./types";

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

/** v1 kept three counters (workers, diggers, soldiers); v2 keeps one per ant type, and a raid in progress is dropped. */
function fromV1(d: Record<string, unknown>): Partial<GameState> {
  const none = Object.fromEntries(ANT_TYPES.map((t) => [t, 0])) as Record<AntType, number>;
  const ants = { ...none, worker: Number(d.workers) || 0, digger: Number(d.diggers) || 0, soldier: Number(d.soldiers) || 0 };
  const { workers: _w, diggers: _d, soldiers: _s, ...rest } = d;
  return { ...(rest as Partial<GameState>), version: 2, ants, hatched: { ...none, ...(d.hatched as object) }, scoutClock: 0, announced: Number(d.colonyLevel) || 1, raid: null, panel: "" };
}

export function migrate(raw: Partial<GameState>): GameState | null {
  const data = raw.version === 1 ? fromV1(raw as Record<string, unknown>) : raw;
  if (data.version !== SAVE_VERSION) {
    return null;
  }
  if (!Array.isArray(data.cells) || !Array.isArray(data.rooms)) {
    return null;
  }
  // Fields added since the save version: a save from before them starts without a trip and without aphids (they arrive when the ranch opens).
  const state = data as GameState;
  state.trip ??= null; state.trips ??= 0;
  state.aphids ??= 0; state.dew ??= 0; state.milkings ??= 0;
  state.rearSeen ??= -1;
  return state;
}

export function saveGame(state: GameState): void {
  state.savedAt = Date.now();
  store.set(KEY, JSON.stringify(state));
}

export function clearGame(): void {
  store.remove(KEY);
}
