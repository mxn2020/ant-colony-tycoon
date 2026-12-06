import { config } from "../sim/config";
import type { Cell, GameState } from "../sim/types";
import { INK, rng, rr, type Ctx } from "./draw";
import { COLS, ROWS, TUNNEL } from "./layout";

const P = config.palette;
const INSET = 0.07;
const COLORS: Record<string, string> = { topsoil: P.topsoilDug, clay: P.clayDug, roots: P.rootsDug };

/** Dug cells merge into one rounded outline: bridges between neighbours, no grid gaps. */
export function drawTunnels(c: Ctx, state: GameState): void {
  const dug = (col: number, row: number): boolean => {
    const cell = state.cells[row * COLS + col];
    return col >= 0 && col < COLS && row >= 1 && row < ROWS - 1 && !!cell && cell.dug;
  };
  const all = new Path2D();
  const layers: Record<string, Path2D> = {};
  const list: Cell[] = [];
  for (const cell of state.cells) {
    if (!dug(cell.col, cell.row)) {
      continue;
    }
    list.push(cell);
    const own = (layers[cell.layer] ??= new Path2D());
    for (const p of [all, own]) {
      shape(p, cell, dug);
    }
  }
  c.lineJoin = "round";
  c.lineWidth = 0.32;
  c.strokeStyle = "rgba(40,24,12,0.22)";
  c.stroke(all);
  c.lineWidth = 0.16;
  c.strokeStyle = INK;
  c.stroke(all);
  for (const name of Object.keys(layers)) {
    c.fillStyle = COLORS[name] ?? P.topsoilDug;
    c.fill(layers[name] ?? all);
  }
  c.save();
  c.clip(all);
  for (const cell of list) {
    speckle(c, cell);
  }
  c.restore();
}

function shape(p: Path2D, cell: Cell, dug: (c: number, r: number) => boolean): void {
  const { col, row } = cell;
  const s = 1 - INSET * 2;
  rr(p, col + INSET, row + INSET, s, s, 0.3);
  if (dug(col + 1, row)) {
    p.rect(col + 0.5, row + INSET, 1, s);
  }
  if (dug(col, row + 1)) {
    p.rect(col + INSET, row + 0.5, s, 1);
  }
  if (dug(col + 1, row) && dug(col, row + 1) && dug(col + 1, row + 1)) {
    p.rect(col + 0.5, row + 0.5, 1, 1);
  }
  if (row === 1 && col === TUNNEL) {
    p.rect(col + INSET, 0.5, s, 1);
  }
}

function speckle(c: Ctx, cell: Cell): void {
  const r = rng(cell.col + 40, cell.row + 40);
  for (let i = 0; i < 6; i += 1) {
    c.fillStyle = i % 2 === 0 ? "rgba(94,59,36,0.18)" : "rgba(255,250,230,0.3)";
    c.beginPath();
    c.arc(cell.col + 0.12 + r() * 0.76, cell.row + 0.12 + r() * 0.76, 0.015 + r() * 0.03, 0, Math.PI * 2);
    c.fill();
  }
}
