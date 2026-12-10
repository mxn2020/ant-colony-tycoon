import { drawTrip } from "./trip";
import { drawRanch } from "./ranch";
import { config } from "../sim/config";
import type { GameState } from "../sim/types";
import { freeSideCell } from "../sim/query";
import { drawRaid } from "./raidView";
import { drawQueen, drawRooms } from "./rooms";
import { drawCrowd } from "./crowd";
import { drawFx, dust } from "./fx";
import { drawFrontier } from "./frontier";
import { COLS, maxScroll, ROWS, SKY } from "./layout";
import { drawSky2 } from "./sky";
import { renderStatic, staticSig } from "./static";
import { blob, INK, rr, type Ctx } from "./draw";
import type { View } from "./types";

export type { View } from "./types";

export function resize(view: View): void {
  const canvas = view.canvas;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (w < 1 || h < 1 || (w === view.w && h === view.h && dpr === view.dpr)) {
    return;
  }
  view.w = w;
  view.h = h;
  view.dpr = dpr;
  view.cell = w / COLS;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  view.world.width = Math.round(w * dpr);
  view.world.height = Math.ceil((SKY + ROWS) * view.cell * dpr);
  view.sig = Number.NaN;
  view.scroll = Math.min(view.scroll, maxScroll(view));
}

export function scrollBy(view: View, delta: number): void {
  view.scroll = Math.max(0, Math.min(maxScroll(view), view.scroll + delta));
}

export function paintWorld(state: GameState, view: View): void {
  if (view.w < 1) {
    return;
  }
  const now = performance.now() / 1000;
  const dt = Math.min(0.1, Math.max(0, now - view.last));
  view.last = now;
  view.time = now;
  trackDug(state, view);
  const sig = staticSig(state);
  if (sig !== view.sig) {
    view.sig = sig;
    renderStatic(view, state);
  }
  const c = view.ctx;
  const s = view.cell * view.dpr;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const sy = Math.round(view.scroll * s);
  c.drawImage(view.world, 0, sy, view.canvas.width, view.canvas.height, 0, 0, view.canvas.width, view.canvas.height);
  c.setTransform(s, 0, 0, s, 0, (SKY - view.scroll) * s);
  drawSky2(c, view.time);
  drawFrontier(c, state, view.time);
  drawRooms(c, state, view);
  drawCrowd(c, state, view);
  drawTrip(c, state, view.time);
  drawRanch(c, state, view.time);
  drawQueen(c, view);
  drawRaid(c, state, view);
  drawFx(c, view, dt);
  focus(c, state, view.time);
}

function trackDug(state: GameState, view: View): void {
  const prev = view.prevDug;
  if (prev) {
    for (const cell of state.cells) {
      if (cell.dug && !prev[cell.row * COLS + cell.col] && cell.row > 0) {
        dust(view, cell.col, cell.row);
      }
    }
  }
  view.prevDug = state.cells.map((cell) => cell.dug);
}

/** The tutorial's glowing frame: on the first cell to dig, then on the new side tunnel to build in. */
function focus(c: Ctx, state: GameState, t: number): void {
  const cell = state.tutorial === 0 ? { col: 7, row: 1 } : state.tutorial === 2 ? freeSideCell(state) : null;
  if (!cell) {
    return;
  }
  const a = 0.6 + Math.sin(t * 5) * 0.4;
  c.beginPath();
  rr(c, cell.col + 0.04, cell.row + 0.04, 0.92, 0.92, 0.2);
  c.lineWidth = 0.14;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 0.08;
  c.strokeStyle = `rgba(255,200,87,${a})`;
  c.stroke();
  blob(c, cell.col + 0.5, cell.row + 0.5 + Math.sin(t * 5) * 0.05, 0.1, 0.1, config.palette.amber, 0.04);
}
