import { ANTS } from "../sim/config";
import { ANT_TYPES, type GameState } from "../sim/types";
import { drawAnt, type AntKind } from "./ants";
import type { Ctx } from "./draw";
import { COLS, QUEEN_ROW, TUNNEL } from "./layout";
import { floatText } from "./fx";
import type { View } from "./types";
import { along, buildWalk, pathTo, queenIndex, walkSig } from "./walk";

const CAP = 80;
const SPEED = 1.1;

function targetFor(state: GameState, view: View, kind: AntKind, i: number): number {
  const walk = view.walk;
  const cells = walk ? walk.cells : [];
  if (cells.length === 0) {
    return COLS + TUNNEL;
  }
  // A raid: everyone who cannot fight hides by the queen, and the soldiers hold the top of the shaft.
  const fighter = kind !== "queen" && ANTS[kind].fighter;
  if (state.raid && !state.raid.outcome) return fighter ? (1 + (i % 2)) * COLS + TUNNEL : (QUEEN_ROW - 1) * COLS + TUNNEL;
  if (kind === "nurse") {
    // Nurses stay with the eggs.
    const homes = state.rooms.filter((r) => r.type === "nursery").map((r) => ({ col: r.col, row: r.row }));
    return pick(homes.length ? homes : cells, i);
  }
  if (fighter) {
    const main = cells.filter((cell) => cell.col === TUNNEL);
    return pick(main.length > 0 ? main : cells, i + 2);
  }
  if (kind === "digger") {
    const face = cells.filter((cell) => facesQueue(state, cell.col, cell.row));
    return pick(face.length > 0 ? face : cells, i);
  }
  return pick(cells, i * 3 + 1);
}

function pick(list: Array<{ col: number; row: number }>, i: number): number {
  const cell = list[(i * 5 + 2) % list.length];
  return cell ? cell.row * COLS + cell.col : COLS + TUNNEL;
}

function facesQueue(state: GameState, col: number, row: number): boolean {
  for (const [dc, dr] of [[0, 1], [-1, 0], [1, 0]] as const) {
    if (state.cells[(row + dr) * COLS + col + dc]?.queued) {
      return true;
    }
  }
  return false;
}

export function drawCrowd(c: Ctx, state: GameState, view: View): void {
  const sig = walkSig(state);
  if (!view.walk || sig !== view.walkSig) {
    view.walk = buildWalk(state);
    view.walkSig = sig;
  }
  const walk = view.walk;
  const queen = queenIndex();
  const counts: Array<[AntKind, number]> = ANT_TYPES.map((t) => [t, state.ants[t]]);
  const total = counts.reduce((sum, [, n]) => sum + n, 0);
  const scale = total > CAP ? CAP / total : 1;
  const t = view.time;
  trails(c, state, view, walk);
  for (const [kind, count] of counts) {
    const n = Math.min(Math.ceil(count * scale), CAP);
    for (let i = 0; i < n; i += 1) {
      const want = targetFor(state, view, kind, i);
      const path = pathTo(walk, state, want === queen ? COLS + TUNNEL : want);
      const pause = kind === "digger" ? 2.2 : kind === "nurse" ? 3 : kind !== "worker" && kind !== "leafcutter" ? 1.6 : 0.6;
      const move = Math.max(0.2, path.len / SPEED);
      const cycle = 2 * move + 2 * pause;
      const tt = (t + i * 1.37 + ANT_TYPES.indexOf(kind as (typeof ANT_TYPES)[number]) * 2.3) % cycle;
      let s = 0;
      let up = false;
      let moving = true;
      if (tt < move) {
        s = tt * SPEED;
      } else if (tt < move + pause) {
        s = path.len;
        moving = false;
      } else if (tt < 2 * move + pause) {
        s = path.len - (tt - move - pause) * SPEED;
        up = true;
      } else {
        moving = false;
      }
      const p = along(path, s);
      // At the dig face a digger throws crumbs; a worker home with food is pleased about it.
      if (!moving && !up && kind === "digger" && Math.random() < 0.04) crumbs(view, p.x, p.y);
      if (!moving && up && kind === "worker" && i % 4 === 0 && Math.random() < 0.004) floatText(view, p.x, p.y - 0.3, "♥", "#FF8FD0");
      const dir = up ? -1 : 1;
      const hx = p.hx * dir;
      const hy = p.hy * dir;
      const lane = (up ? -0.1 : 0.1) + ((i % 3) - 1) * 0.07;
      drawAnt(c, {
        kind,
        x: p.x - hy * lane * 0.9,
        y: p.y + hx * lane * 0.9,
        ang: moving || Math.abs(hx) + Math.abs(hy) > 0.1 ? Math.atan2(hy, hx) : Math.PI / 2,
        size: 0.86 * (kind === "queen" ? 1 : ANTS[kind].size),
        phase: t * 7 + i,
        moving,
        carry: (kind === "worker" || kind === "leafcutter") && up,
      });
    }
  }
}

/** Faint amber dots along the ways the workers carry food: the colony's scent trails. */
function trails(c: Ctx, state: GameState, view: View, walk: NonNullable<View["walk"]>): void {
  if (state.raid && !state.raid.outcome) return;
  c.fillStyle = "rgba(255,200,87,0.35)";
  const seen = new Set<number>();
  for (let i = 0; i < Math.min(6, state.ants.worker); i += 1) {
    const want = targetFor(state, view, "worker", i);
    if (seen.has(want)) continue;
    seen.add(want);
    const path = pathTo(walk, state, want);
    for (let s = 0.4; s < path.len; s += 0.3) { const p = along(path, s); c.fillRect(p.x - 0.025, p.y - 0.025, 0.05, 0.05); }
  }
}
/** Bits of soil flying off the dig face. */
function crumbs(view: View, x: number, y: number): void {
  if (view.fx.length > 100) return;
  for (let k = 0; k < 2; k += 1) view.fx.push({ kind: "dust", x, y, vx: (Math.random() - 0.5) * 1.2, vy: -0.4 - Math.random() * 0.6, age: 0, life: 0.45, size: 0.05 });
}
