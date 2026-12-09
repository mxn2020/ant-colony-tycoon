import type { GameState } from "../sim/types";
import { drawAnt } from "./ants";
import { blob, INK, line, type Ctx } from "./draw";

/** Where the aphids live: a stalk on the surface left of the entrance, and the middle of the herd (for effects). */
export const RANCH_X = 2.6, RANCH_Y = -0.45;
const GROUND = 0.34, TOP = -1.15;
/** Each aphid's place on the stalk, bottom up, alternating sides. */
const SLOTS = Array.from({ length: 8 }, (_, i) => ({ t: 0.12 + i * 0.105, side: i % 2 === 0 ? -1 : 1 }));

const stalkAt = (t: number): [number, number] => [RANCH_X + Math.sin(t * 2.2) * 0.12, GROUND + (TOP - GROUND) * t];

/**
 * The ranch: a tall stalk with leaves and a bud, its aphids clinging to it, each with a drop of honeydew that swells as the herd fills and glints once it is full,
 * and a worker ant keeping watch at the foot.
 */
export function drawRanch(c: Ctx, state: GameState, time: number): void {
  if (state.aphids <= 0) return;
  const pts: number[] = [];
  for (let k = 0; k <= 12; k += 1) pts.push(...stalkAt(k / 12));
  line(c, pts, 0.13, INK);
  line(c, pts, 0.07, "#5DB33C");
  leaf(c, ...stalkAt(0.3), -1, 0.5);
  leaf(c, ...stalkAt(0.62), 1, -0.4);
  const [bx, by] = stalkAt(1);
  blob(c, bx, by - 0.08, 0.11, 0.15, "#FF8FD0", 0.05);
  blob(c, bx, by + 0.03, 0.09, 0.05, "#5DB33C", 0.04);
  const full = state.dew >= 1;
  for (let i = 0; i < Math.min(state.aphids, SLOTS.length); i += 1) {
    const s = SLOTS[i]!, [sx, sy] = stalkAt(s.t), bob = Math.sin(time * 2 + i * 1.7) * 0.012;
    aphid(c, sx + s.side * 0.1, sy + bob, s.side, state.dew, full ? 0.5 + Math.sin(time * 6 + i) * 0.5 : 0);
  }
  drawAnt(c, { kind: "worker", x: RANCH_X + 0.55, y: GROUND + 0.02, ang: Math.PI, size: 0.42, phase: time * 1.5, moving: false, carry: false });
}

function leaf(c: Ctx, x: number, y: number, side: number, rot: number): void {
  blob(c, x + side * 0.2, y, 0.22, 0.08, "#7ED957", 0.05, rot);
}

/** One aphid: a round green body with a dark eye and two little tubes, and its drop of honeydew beneath. */
function aphid(c: Ctx, x: number, y: number, side: number, dew: number, glint: number): void {
  line(c, [x - side * 0.08, y - 0.03, x - side * 0.14, y - 0.08], 0.025, INK);
  blob(c, x, y, 0.1, 0.075, "#B6EC7A", 0.04);
  blob(c, x + side * 0.06, y - 0.015, 0.018, 0.018, INK, 0);
  const r = 0.015 + 0.045 * Math.min(1, dew);
  blob(c, x - side * 0.02, y + 0.07 + r, r * 0.85, r, "rgba(255,206,90,0.9)", 0.025);
  if (glint > 0) blob(c, x - side * 0.02 - r * 0.3, y + 0.07 + r * 0.7, r * 0.25, r * 0.25, `rgba(255,255,255,${glint.toFixed(2)})`, 0);
}

/** Is a point of the world (in cells) on the ranch? Its taps milk the herd or open the ranch. */
export function ranchHit(x: number, y: number): boolean {
  return Math.abs(x - RANCH_X) < 0.8 && y > TOP - 0.3 && y < GROUND + 0.25;
}
