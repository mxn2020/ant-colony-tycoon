import trips from "../../config/trips.json";
import { ANTS, config } from "./config";
import { emit } from "./events";
import { bump, noteTreasure, toast } from "./meta";
import { foodPerSecond } from "./rules";
import { ANT_TYPES, type AntType, type GameState } from "./types";

/** A foraging trip's destination (config/trips.json). */
export interface TripSpec { id: string; name: string; desc: string; level: number; ants: Partial<Record<AntType, number>>; minutes: number; foodSeconds: number; minFood: number; jelly: number; treasure: boolean }
export const TRIPS = trips.trips as TripSpec[];
const T = config.texts;

/** The ants a trip takes, as "3 Workers, 1 Soldier". */
export function crew(spec: TripSpec): string {
  return ANT_TYPES.filter((t) => spec.ants[t]).map((t) => `${spec.ants[t]} ${ANTS[t].name}${spec.ants[t]! > 1 ? "s" : ""}`).join(", ");
}

/** What the trip brings home if it leaves now: food by today's food rate, jelly, and a treasure not found yet (for a treasure trip). */
export function tripReward(state: GameState, spec: TripSpec): { food: number; jelly: number; treasure: string | null } {
  const treasure = spec.treasure ? config.treasures.names.find((n) => !state.treasures.includes(n)) ?? null : null;
  return { food: Math.round(Math.max(spec.minFood, foodPerSecond(state) * spec.foodSeconds)), jelly: spec.jelly, treasure };
}

/** Why the trip can't leave now ("" when it can). */
export function tripBlock(state: GameState, spec: TripSpec): string {
  if (state.colonyLevel < spec.level) return T.tripLocked.replace("{n}", String(spec.level));
  if (state.trip) return state.trip.left > 0 ? T.tripBusy : T.tripCollectFirst;
  if (state.raid) return T.tripRaid;
  const short = ANT_TYPES.find((t) => (spec.ants[t] ?? 0) > state.ants[t]);
  return short ? T.tripNeed.replace("{who}", crew(spec)) : "";
}

export function startTrip(state: GameState, id: string): string {
  const spec = TRIPS.find((s) => s.id === id);
  if (!spec) return "";
  const block = tripBlock(state, spec);
  if (block) { toast(state, block); emit({ k: "no" }); return block; }
  const ants: Partial<Record<AntType, number>> = {};
  for (const t of ANT_TYPES) { const n = spec.ants[t] ?? 0; if (n) { state.ants[t] -= n; ants[t] = n; } }
  const total = spec.minutes * 60;
  state.trip = { id, left: total, total, ants, ...tripReward(state, spec) };
  state.panel = "";
  toast(state, T.tripGone.replace("{name}", spec.name));
  emit({ k: "tripOut" });
  return "";
}

/** The trip's clock runs on (in play and while away); it says so once when the ants are home. */
export function stepTrip(state: GameState, dt: number): void {
  const trip = state.trip;
  if (!trip || trip.left <= 0) return;
  trip.left -= dt;
  if (trip.left <= 0) {
    trip.left = 0;
    toast(state, T.tripHome);
    emit({ k: "tripHome" });
  }
}

/** The foragers come in: they rejoin the colony and unload what they found. */
export function collectTrip(state: GameState): void {
  const trip = state.trip;
  if (!trip || trip.left > 0) return;
  for (const t of ANT_TYPES) state.ants[t] += trip.ants[t] ?? 0;
  state.food += trip.food;
  state.jelly += trip.jelly;
  if (trip.treasure) noteTreasure(state, trip.treasure);
  state.trips += 1;
  state.trip = null;
  bump(state, "trip", 1);
  emit({ k: "tripLoot", food: trip.food, jelly: trip.jelly });
}

/** Ants away on a trip still count toward the colony's room (they come back to it). */
export function awayPop(state: GameState): number {
  const ants = state.trip?.ants ?? {};
  return ANT_TYPES.reduce((n, t) => n + (ANTS[t].fighter ? 0 : ants[t] ?? 0), 0);
}
