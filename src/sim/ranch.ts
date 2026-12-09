import { config } from "./config";
import { emit } from "./events";
import { toast } from "./meta";
import { foodPerSecond } from "./rules";
import type { GameState } from "./types";

const A = config.aphids, T = config.texts;

/** The ranch opens at its colony level. */
export const ranchOpen = (state: GameState): boolean => state.colonyLevel >= A.level;
/** The herd is full of honeydew: milking now also brings royal jelly. */
export const ranchFull = (state: GameState): boolean => state.aphids > 0 && state.dew >= 1;
/** Food for the next aphid, or null with a full herd. */
export const aphidCost = (state: GameState): number | null => (state.aphids >= A.max ? null : Math.round(A.costBase * A.costGrowth ** (state.aphids - A.start)));

/** What milking brings now: food by today's food rate and how full the herd is, plus jelly when it is full. */
export function milkLoot(state: GameState): { food: number; jelly: number } {
  const perAphid = Math.max(A.minFood, foodPerSecond(state) * A.foodSeconds);
  return { food: Math.round(perAphid * state.aphids * Math.min(1, state.dew)), jelly: ranchFull(state) ? Math.floor(state.aphids / A.jellyPer) : 0 };
}

/** Honeydew builds up (in play and, through `applyOffline`, while away). The first aphids arrive, already full, when the ranch opens. */
export function stepRanch(state: GameState, dt: number): void {
  if (!ranchOpen(state)) return;
  if (state.aphids === 0) {
    state.aphids = A.start; state.dew = 1;
    toast(state, T.ranchNew);
    emit({ k: "ranchOpen" });
    return;
  }
  const was = state.dew;
  state.dew = Math.min(1, state.dew + dt / A.fillSeconds);
  if (was < 1 && state.dew >= 1) emit({ k: "dewFull" });
}

/** Milk the herd: its honeydew comes in as food (never thrown away, like a trip's load), with jelly when it was full. */
export function milk(state: GameState): void {
  if (!ranchOpen(state) || state.aphids === 0) return;
  if (state.dew < A.minFill) { toast(state, T.ranchNotYet); emit({ k: "no" }); return; }
  const loot = milkLoot(state);
  state.food += loot.food;
  state.jelly += loot.jelly;
  state.dew = 0;
  state.milkings += 1;
  emit({ k: "milk", ...loot });
}

export function buyAphid(state: GameState): void {
  const cost = aphidCost(state);
  if (cost === null || !ranchOpen(state)) return;
  if (state.food < cost) { toast(state, T.ranchCant.replace("{n}", String(cost))); emit({ k: "no" }); return; }
  state.food -= cost;
  state.aphids += 1;
  emit({ k: "aphid" });
}
