import { config } from "../sim/config";
import type { Cell, GameState } from "../sim/types";
import { INK, mix, rng, rr, type Ctx } from "./draw";
import { COLS, ROWS, TUNNEL } from "./layout";

const P = config.palette;
const INSET = 0.07;
const COLORS: Record<string, string> = { topsoil: P.topsoilDug, clay: P.clayDug, roots: P.rootsDug };

/**
 * The tunnels, cut into the soil with depth: a dark halo where the soil around them is shaded, the floor in each layer's
 * colour, a soft shadow under the ceiling and down the walls, packed floors where the ants walk, and a lit rim.
 * Dug cells merge into one rounded outline: bridges between neighbours, no grid gaps.
 */
export function drawTunnels(c: Ctx, state: GameState): void {
  const dug = (col: number, row: number): boolean => {
    const cell = state.cells[row * COLS + col];
    return col >= 0 && col < COLS && row >= 1 && row < ROWS - 1 && !!cell && cell.dug;
  };
  const all = new Path2D();
  const layers: Record<string, Path2D> = {};
  const list: Cell[] = [];
  for (const cell of state.cells) {
    if (!dug(cell.col, cell.row)) continue;
    list.push(cell);
    const own = (layers[cell.layer] ??= new Path2D());
    for (const p of [all, own]) shape(p, cell, dug);
  }
  const px = c.getTransform().a; // device pixels per cell: shadow sizes are in pixels, not cells
  // The soil darkens around every tunnel.
  c.save(); c.shadowColor = "rgba(20,10,4,0.75)"; c.shadowBlur = px * 0.35; c.fillStyle = "rgba(20,10,4,0.5)"; c.fill(all); c.restore();
  c.lineJoin = "round";
  c.lineWidth = 0.14;
  c.strokeStyle = INK;
  c.stroke(all);
  for (const name of Object.keys(layers)) {
    const base = COLORS[name] ?? P.topsoilDug;
    c.fillStyle = base;
    c.fill(layers[name] ?? all);
  }
  c.save();
  c.clip(all);
  // A gentle vertical fall-off in each cell: lighter near the floor where the light pools, darker under the ceiling.
  for (const cell of list) {
    const g = c.createLinearGradient(0, cell.row, 0, cell.row + 1);
    g.addColorStop(0, "rgba(40,24,12,0.18)"); g.addColorStop(0.6, "rgba(255,240,210,0)"); g.addColorStop(1, "rgba(255,240,210,0.12)");
    c.fillStyle = g; c.fillRect(cell.col - 0.05, cell.row, 1.1, 1.02);
  }
  // Inner shadow: the outline casts a soft shadow inward and downward, so the ceiling overhangs.
  c.shadowColor = "rgba(30,16,6,0.7)"; c.shadowBlur = px * 0.22; c.shadowOffsetY = px * 0.1;
  c.lineWidth = 0.3; c.strokeStyle = INK; c.stroke(all);
  c.shadowColor = "transparent";
  for (const cell of list) {
    if (!dug(cell.col, cell.row + 1)) floor(c, cell, COLORS[cell.layer] ?? P.topsoilDug);
    speckle(c, cell);
  }
  c.restore();
  // A thin lit rim along the top edges, where the light catches the soil.
  c.save(); c.translate(0, 0.035); c.lineWidth = 0.035; c.strokeStyle = "rgba(255,236,200,0.35)"; c.stroke(all); c.restore();
  for (const cell of list) crumble(c, cell, dug);
}

const SOIL: Record<string, string> = { topsoil: P.topsoil, clay: P.clay, roots: P.roots };
/**
 * Rough walls: lumps of the surrounding soil bulge over every edge that faces undug ground, each with a dark line on its
 * tunnel side, so the tunnels look dug rather than cut out with scissors.
 */
function crumble(c: Ctx, cell: Cell, dug: (c: number, r: number) => boolean): void {
  const r = rng(cell.col + 90, cell.row + 90), soil = SOIL[cell.layer] ?? P.topsoil;
  const sides: Array<[dc: number, dr: number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  for (const [dc, dr] of sides) {
    if (dug(cell.col + dc, cell.row + dr) || (dr === -1 && cell.row === 1)) continue;
    for (let i = 0; i < 4; i++) {
      const along = 0.18 + i * 0.21 + (r() - 0.5) * 0.08, size = 0.035 + r() * 0.05;
      const ex = dc === 0 ? cell.col + along : cell.col + (dc > 0 ? 1 - INSET : INSET);
      const ey = dr === 0 ? cell.row + along : cell.row + (dr > 0 ? 1 - INSET : INSET);
      c.beginPath(); c.ellipse(ex, ey, size * (dc === 0 ? 1.4 : 0.8), size * (dc === 0 ? 0.8 : 1.4), 0, 0, Math.PI * 2);
      c.fillStyle = soil; c.fill(); c.lineWidth = 0.02; c.strokeStyle = "rgba(40,24,12,0.55)"; c.stroke();
    }
  }
}

/** Packed earth where ants walk: a slightly lighter, worn strip with a few crumbs and tiny footprints. */
function floor(c: Ctx, cell: Cell, base: string): void {
  const x = cell.col, y = cell.row + 1 - INSET, r = rng(cell.col + 70, cell.row + 70);
  c.fillStyle = mix(base, "#FFF4DC", 0.28);
  c.beginPath(); c.ellipse(x + 0.5, y - 0.04, 0.56, 0.11, 0, Math.PI, 0); c.fill();
  c.fillStyle = "rgba(94,59,36,0.35)";
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + 0.15 + r() * 0.7, y - 0.05 - r() * 0.05, 0.018, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = "rgba(63,42,26,0.25)";
  for (let i = 0; i < 3; i++) { const fx = x + 0.2 + i * 0.25; c.fillRect(fx, y - 0.1, 0.03, 0.015); c.fillRect(fx + 0.05, y - 0.07, 0.03, 0.015); }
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
