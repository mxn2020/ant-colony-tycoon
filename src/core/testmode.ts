import type { Store } from "../platform/types";
import { ANTS, config } from "../sim/config";
import { storageCap } from "../sim/rules";
import { ANT_TYPES, type GameState } from "../sim/types";

/**
 * Test mode (`?unlock=all`): the colony at its top level with every ant type, every layer, trip and upgrade open, a full aphid herd, full stores and plenty of jelly, the tutorial
 * done, and nothing kept: the save lives in memory, so a tester's visit never touches the player's real colony.
 */
declare const __TESTERS__: boolean;
/** Compiled out of the CrazyGames package (vite.config.ts); outside Vite (tools/playbot) the constant is simply absent. */
const testers = typeof __TESTERS__ === "undefined" || __TESTERS__;
export const UNLOCK_ALL = testers && typeof location !== "undefined" && new URLSearchParams(location.search).get("unlock") === "all";

/** A store that forgets everything when the page closes. */
export function memoryStore(): Store {
  const m = new Map<string, string>();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => { m.set(k, v); }, remove: (k) => { m.delete(k); } };
}

export function unlockAll(state: GameState): void {
  const top = Math.max(...ANT_TYPES.map((t) => ANTS[t].level), 6) + 2;
  state.colonyLevel = state.announced = top;
  state.tutorial = 4; state.briefed = true; state.rockBreakers = true;
  for (const t of ANT_TYPES) state.ants[t] = Math.max(state.ants[t], t === "worker" ? 12 : 5);
  for (const t of ANT_TYPES) state.hatched[t] = Math.max(state.hatched[t], 1);
  state.jelly = 999;
  state.aphids = config.aphids.max; state.dew = 1;
  state.food = storageCap(state);
  state.nextRaidAt = state.activeMs / 1000 + 600; // ten quiet minutes before the first raid
}
