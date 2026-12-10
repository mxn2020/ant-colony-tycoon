import { ANT_TYPES, type AntType, type GameState } from "../sim/types";
import { drawAnt } from "./ants";
import { blob, type Ctx } from "./draw";
import { COLS, TUNNEL } from "./layout";

/** How long the crew takes to walk off the edge of the farm (and back), in seconds of the trip. */
const WALK = 6, GROUND = 0.36, GAP = 0.55;

/**
 * The foraging crew on the surface: they file out of the entrance and off to the right as the trip starts, file back in carrying their load as it ends,
 * and wait by the entrance with it until the trip is unloaded.
 */
export function drawTrip(c: Ctx, state: GameState, time: number): void {
  const trip = state.trip;
  if (!trip) return;
  const crew: AntType[] = ANT_TYPES.flatMap((t) => Array.from({ length: trip.ants[t] ?? 0 }, () => t));
  const out = trip.total - trip.left, start = TUNNEL + 0.9, end = COLS + 1;
  if (trip.left <= 0) {
    // Home: a little heap of the load by the entrance, the crew standing round it.
    blob(c, start + 0.7, GROUND + 0.06, 0.34, 0.12, "#E8B04A", 0.05);
    blob(c, start + 0.62, GROUND - 0.02, 0.16, 0.08, "#7ED957", 0.04);
    crew.forEach((kind, i) => drawAnt(c, { kind, x: start + 0.2 + i * 0.32, y: GROUND, ang: Math.PI, size: 0.42, phase: time * 2 + i, moving: false, carry: true }));
    return;
  }
  const leaving = out < WALK, coming = trip.left < WALK;
  if (!leaving && !coming) return;
  const k = leaving ? out / WALK : 1 - trip.left / WALK, head = leaving ? start + (end - start) * k : end - (end - start) * k;
  crew.forEach((kind, i) => {
    const x = leaving ? head - i * GAP : head + i * GAP;
    if (x < start - 0.1 || x > end) return;
    drawAnt(c, { kind, x, y: GROUND, ang: leaving ? 0 : Math.PI, size: 0.42, phase: time * 10 + i, moving: true, carry: coming });
  });
}
