import type { GameState } from "../sim/types";
import { drawAnt, type AntKind } from "./ants";
import type { Ctx } from "./draw";
import { COLS, TUNNEL } from "./layout";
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
  if (kind === "soldier") {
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
  const counts: Array<[AntKind, number]> = [
    ["worker", state.workers],
    ["digger", state.diggers],
    ["soldier", state.soldiers],
  ];
  const total = counts.reduce((sum, [, n]) => sum + n, 0);
  const scale = total > CAP ? CAP / total : 1;
  const t = view.time;
  for (const [kind, count] of counts) {
    const n = Math.min(Math.ceil(count * scale), CAP);
    for (let i = 0; i < n; i += 1) {
      const want = targetFor(state, view, kind, i);
      const path = pathTo(walk, state, want === queen ? COLS + TUNNEL : want);
      const pause = kind === "digger" ? 2.2 : kind === "soldier" ? 1.6 : 0.6;
      const move = Math.max(0.2, path.len / SPEED);
      const cycle = 2 * move + 2 * pause;
      const tt = (t + i * 1.37 + (kind === "digger" ? 3 : kind === "soldier" ? 5 : 0)) % cycle;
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
      const dir = up ? -1 : 1;
      const hx = p.hx * dir;
      const hy = p.hy * dir;
      const lane = (up ? -0.1 : 0.1) + ((i % 3) - 1) * 0.07;
      drawAnt(c, {
        kind,
        x: p.x - hy * lane * 0.9,
        y: p.y + hx * lane * 0.9,
        ang: moving || Math.abs(hx) + Math.abs(hy) > 0.1 ? Math.atan2(hy, hx) : Math.PI / 2,
        size: 0.72,
        phase: t * 7 + i,
        moving,
        carry: kind === "worker" && up,
      });
    }
  }
}
