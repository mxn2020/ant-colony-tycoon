import type { Cell, GameState } from "../sim/types";
import { COLS, QUEEN_ROW, ROWS, TUNNEL } from "./layout";

export interface Pt {
  x: number;
  y: number;
}

export interface Path {
  pts: Pt[];
  cum: number[];
  len: number;
}

export interface Walk {
  cells: Cell[];
  parent: Map<number, number>;
  paths: Map<number, Path>;
}

const SURFACE: Pt = { x: TUNNEL + 0.5, y: 0.1 };

export function walkSig(state: GameState): number {
  let h = 7;
  for (const cell of state.cells) {
    h = (Math.imul(h, 33) + (cell.dug ? 1 : 0) + (cell.queued ? 2 : 0)) | 0;
  }
  return h;
}

/** Breadth-first tree of dug cells from the entrance, so ants follow real tunnels. */
export function buildWalk(state: GameState): Walk {
  const parent = new Map<number, number>();
  const cells: Cell[] = [];
  const root = COLS + TUNNEL;
  const queue = [root];
  parent.set(root, -1);
  for (let head = 0; head < queue.length; head += 1) {
    const idx = queue[head] ?? root;
    const cell = state.cells[idx];
    if (!cell) {
      continue;
    }
    cells.push(cell);
    for (const [dc, dr] of [[0, 1], [-1, 0], [1, 0], [0, -1]] as const) {
      const nc = cell.col + dc;
      const nr = cell.row + dr;
      const ni = nr * COLS + nc;
      const next = state.cells[ni];
      if (nc < 0 || nc >= COLS || nr < 1 || nr >= ROWS - 1 || !next || !next.dug || parent.has(ni)) {
        continue;
      }
      parent.set(ni, idx);
      queue.push(ni);
    }
  }
  return { cells, parent, paths: new Map() };
}

export function pathTo(walk: Walk, state: GameState, idx: number): Path {
  const known = walk.paths.get(idx);
  if (known) {
    return known;
  }
  const pts: Pt[] = [];
  let cur = idx;
  while (cur >= 0) {
    const cell = state.cells[cur];
    if (cell) {
      pts.push({ x: cell.col + 0.5, y: cell.row + 0.5 });
    }
    cur = walk.parent.get(cur) ?? -1;
  }
  pts.push(SURFACE);
  pts.reverse();
  const cum = [0];
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1] ?? SURFACE;
    const b = pts[i] ?? SURFACE;
    cum.push((cum[i - 1] ?? 0) + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const path = { pts, cum, len: cum[cum.length - 1] ?? 0 };
  walk.paths.set(idx, path);
  return path;
}

/** Point and heading at distance s along a path. */
export function along(path: Path, s: number): { x: number; y: number; hx: number; hy: number } {
  const pts = path.pts;
  for (let i = 1; i < pts.length; i += 1) {
    const end = path.cum[i] ?? 0;
    if (s <= end || i === pts.length - 1) {
      const a = pts[i - 1] ?? SURFACE;
      const b = pts[i] ?? SURFACE;
      const seg = Math.max(0.0001, end - (path.cum[i - 1] ?? 0));
      const t = Math.max(0, Math.min(1, (s - (path.cum[i - 1] ?? 0)) / seg));
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, hx: (b.x - a.x) / seg, hy: (b.y - a.y) / seg };
    }
  }
  return { x: SURFACE.x, y: SURFACE.y, hx: 0, hy: 1 };
}

export function queenIndex(): number {
  return QUEEN_ROW * COLS + TUNNEL;
}
