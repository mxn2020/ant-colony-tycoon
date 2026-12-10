import type { GameState } from "../sim/types";
import { drawEntrance, drawGrass, drawSky } from "./surface";
import { drawSoil } from "./soil";
import { drawTunnels } from "./tunnels";
import { COLS, ROWS, SKY } from "./layout";
import type { View } from "./types";

/** Cheap hash of everything the cached soil canvas depends on. */
export function staticSig(state: GameState): number {
  let h = 17;
  for (let i = 0; i < state.cells.length; i += 1) {
    const cell = state.cells[i];
    if (!cell) {
      continue;
    }
    const stage = cell.progress > 0 ? Math.ceil((cell.progress / Math.max(1, cell.hardness)) * 4) : 0;
    const kind = cell.kind.charCodeAt(0) + cell.kind.length;
    const bits = (cell.dug ? 1 : 0) | (cell.queued ? 2 : 0) | (stage << 2) | (kind << 5);
    h = (Math.imul(h, 31) + bits + i) | 0;
  }
  return h;
}

export function renderStatic(view: View, state: GameState): void {
  const c = view.wctx;
  const s = view.cell * view.dpr;
  c.setTransform(s, 0, 0, s, 0, SKY * s);
  c.clearRect(-0.1, -SKY - 0.1, COLS + 0.2, SKY + ROWS + 0.2);
  drawSky(c);
  drawSoil(c, state);
  drawGrass(c);
  drawTunnels(c, state);
  drawEntrance(c);
}
