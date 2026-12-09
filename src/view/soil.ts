import { config } from "../sim/config";
import type { GameState } from "../sim/types";
import { cellDetails } from "./cells";
import { blob, INK, mix, rng, type Ctx } from "./draw";
import { COLS, ROWS } from "./layout";

const P = config.palette;
const DARK = "#3A2414";

/** The soil layers, each with its colour; the borders between them wave instead of running straight. */
export const BANDS: Array<[from: number, to: number, color: string]> = config.soil.layers.map((l) => [l.from === 1 ? 0 : l.from, l.to + 1, P[l.name as "topsoil" | "clay" | "roots"]]);

/** Height of the wavy border at `x` below the row `y`: two slow waves and a little jitter, the same every time. */
export const border = (x: number, y: number) => y + Math.sin(x * 1.3 + y) * 0.16 + Math.sin(x * 3.1 + y * 2) * 0.07;

/**
 * The cut through the ground: layered strata with wavy borders and sediment streaks, grain at three sizes, pebbles, roots
 * hanging from the grass, a few buried fossils, the cell details (food, treasure, rock, cracks, queued cells), and a shade
 * that deepens with depth so the colony seems to go down into the dark.
 */
export function drawSoil(c: Ctx, state: GameState): void {
  for (const [from, to, color] of BANDS) {
    c.beginPath();
    c.moveTo(0, from === 0 ? 0 : border(0, from));
    for (let x = 0; x <= COLS; x += 0.25) c.lineTo(x, from === 0 ? 0 : border(x, from));
    c.lineTo(COLS, to + 0.4); c.lineTo(0, to + 0.4); c.closePath();
    const g = c.createLinearGradient(0, from, 0, to);
    g.addColorStop(0, mix(color, "#FFFFFF", 0.08)); g.addColorStop(1, mix(color, DARK, 0.35));
    c.fillStyle = g; c.fill();
    if (from > 0) {
      // The border itself: a darker seam with a light line just under it.
      c.beginPath(); for (let x = 0; x <= COLS; x += 0.25) c.lineTo(x, border(x, from));
      c.lineWidth = 0.07; c.strokeStyle = "rgba(40,24,12,0.45)"; c.stroke();
      c.translate(0, 0.06); c.lineWidth = 0.03; c.strokeStyle = "rgba(255,235,200,0.18)"; c.stroke(); c.translate(0, -0.06);
    }
  }
  streaks(c);
  grain(c);
  pebbles(c);
  hangingRoots(c);
  fossils(c);
  crystal(c);
  depthShade(c);
  for (const cell of state.cells) if (cell.row > 0 && cell.row < ROWS - 1 && !cell.dug) cellDetails(c, cell);
}

/** Thin sediment lines along each layer, following its wave. */
function streaks(c: Ctx): void {
  const r = rng(21, 4);
  for (let i = 0; i < 46; i++) {
    const y0 = 1 + r() * (ROWS - 2), x0 = r() * COLS, len = 1 + r() * 3;
    c.beginPath();
    for (let x = x0; x < x0 + len; x += 0.2) c.lineTo(x, border(x, y0) + Math.sin(x * 2 + i) * 0.03);
    c.lineWidth = 0.025 + r() * 0.03; c.lineCap = "round";
    c.strokeStyle = r() < 0.5 ? "rgba(40,24,12,0.16)" : "rgba(255,235,200,0.1)"; c.stroke();
  }
}

/** Grain at three sizes: fine specks, grit and small light flecks. */
function grain(c: Ctx): void {
  const r = rng(3, 17);
  for (let i = 0; i < COLS * ROWS * 9; i++) {
    const x = r() * COLS, y = 0.1 + r() * (ROWS - 1.1), k = r();
    c.fillStyle = k < 0.45 ? "rgba(40,24,12,0.28)" : k < 0.8 ? "rgba(94,59,36,0.35)" : "rgba(255,240,210,0.18)";
    const s = k < 0.8 ? 0.015 + r() * 0.025 : 0.012;
    c.beginPath(); c.ellipse(x, y, s * 1.4, s, r() * 3, 0, Math.PI * 2); c.fill();
  }
}

/** Rounded pebbles with a light top and a shadow under them, bigger and greyer deeper down. */
function pebbles(c: Ctx): void {
  const r = rng(9, 2);
  for (let i = 0; i < 70; i++) {
    const x = r() * COLS, y = 1 + r() * (ROWS - 2.4), depth = y / ROWS, rx = 0.05 + r() * 0.08 + depth * 0.06, ry = rx * (0.6 + r() * 0.3);
    blob(c, x + 0.02, y + 0.03, rx, ry, "rgba(30,18,8,0.35)", 0);
    blob(c, x, y, rx, ry, mix("#B89A7A", "#7D7F86", depth), 0.025, r() * 2);
    blob(c, x - rx * 0.3, y - ry * 0.35, rx * 0.35, ry * 0.25, "rgba(255,255,255,0.35)", 0);
  }
}

/** Grass roots reaching down into the topsoil. */
function hangingRoots(c: Ctx): void {
  const r = rng(13, 5);
  c.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    let x = r() * COLS, y = 0.45;
    const len = 0.8 + r() * 1.6;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 0.25; y += len / 6; c.lineTo(x, y); }
    c.lineWidth = 0.05; c.strokeStyle = "rgba(40,24,12,0.35)"; c.stroke();
    c.lineWidth = 0.025; c.strokeStyle = "#C9A27A"; c.stroke();
  }
}

/** A few things buried long ago: snail shells, a leaf print and a bone. Placed by rows so each layer has its own. */
function fossils(c: Ctx): void {
  const r = rng(31, 8);
  for (let i = 0; i < 7; i++) {
    const x = 0.6 + r() * (COLS - 1.2), y = 3 + i * 3 + r() * 1.5, kind = i % 3;
    c.save(); c.translate(x, y); c.rotate(r() * 6);
    c.strokeStyle = "rgba(255,240,215,0.35)"; c.lineWidth = 0.035; c.lineCap = "round";
    if (kind === 0) {
      c.beginPath(); for (let a = 0; a < Math.PI * 5; a += 0.2) { const rad = 0.03 + a * 0.016; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } c.stroke();
    } else if (kind === 1) {
      c.beginPath(); c.moveTo(-0.25, 0); c.lineTo(0.25, 0); for (let k = -2; k <= 2; k++) { c.moveTo(k * 0.09, 0); c.lineTo(k * 0.09 + 0.06, -0.1); c.moveTo(k * 0.09, 0); c.lineTo(k * 0.09 + 0.06, 0.1); } c.stroke();
    } else {
      c.lineWidth = 0.06; c.beginPath(); c.moveTo(-0.18, 0); c.lineTo(0.18, 0); c.stroke();
      for (const sx of [-0.2, 0.2]) for (const sy of [-0.04, 0.04]) { c.beginPath(); c.arc(sx, sy, 0.045, 0, Math.PI * 2); c.fillStyle = "rgba(255,240,215,0.35)"; c.fill(); }
    }
    c.restore();
  }
}

/** Deeper is darker: a soft shade over the whole cut, plus a dark edge at the sides like a glass ant farm's frame. */
function depthShade(c: Ctx): void {
  const g = c.createLinearGradient(0, 0, 0, ROWS);
  g.addColorStop(0, "rgba(20,10,4,0)"); g.addColorStop(0.35, "rgba(20,10,4,0.1)"); g.addColorStop(1, "rgba(20,10,4,0.42)");
  c.fillStyle = g; c.fillRect(0, 0, COLS, ROWS);
  for (const [x, dir] of [[0, 1], [COLS, -1]] as const) {
    const s = c.createLinearGradient(x, 0, x + dir * 0.6, 0);
    s.addColorStop(0, "rgba(20,10,4,0.4)"); s.addColorStop(1, "rgba(20,10,4,0)");
    c.fillStyle = s; c.fillRect(dir === 1 ? 0 : COLS - 0.6, 0, 0.6, ROWS);
  }
}

function crystal(c: Ctx): void {
  const y = ROWS - 1;
  const g = c.createLinearGradient(0, y, 0, y + 1);
  g.addColorStop(0, "#3A3F7A");
  g.addColorStop(1, "#1E2250");
  c.fillStyle = g;
  c.fillRect(0, y, COLS, 1);
  const r = rng(5, 9);
  for (let i = 0; i < 26; i += 1) {
    const x = r() * COLS;
    const h = 0.18 + r() * 0.3;
    const base = y + 1;
    const w = 0.07 + r() * 0.06;
    c.beginPath();
    c.moveTo(x - w, base);
    c.lineTo(x - w * 0.4, base - h);
    c.lineTo(x + w * 0.5, base - h * 0.8);
    c.lineTo(x + w, base);
    c.closePath();
    c.fillStyle = i % 3 === 0 ? "#D6A8FF" : P.crystal;
    c.fill();
    c.lineWidth = 0.035;
    c.strokeStyle = INK;
    c.stroke();
  }
}
