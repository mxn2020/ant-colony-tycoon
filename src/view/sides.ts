import { config } from "../sim/config";
import { blob, INK, mix, rng, text, type Ctx } from "./draw";
import { COLS, ROWS, SKY } from "./layout";
import { BANDS, border } from "./soil";
import { night } from "./sky";
import type { View } from "./types";

const P = config.palette;
/** The world on either side of the farm, a little darker so the farm stands out like the glass of an ant farm. */
const DIM = 0.3;

interface Sides { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; art: HTMLCanvasElement; key: string; left: number; worms: Array<{ x: number; y: number; len: number; side: number }> }
let sides: Sides | null = null;

/**
 * Wide screens: the ground goes on past the farm. A canvas behind it continues the sky, the grass and every soil layer, with
 * other creatures' homes in it (worm burrows, a sleeping mole, seed caches, a beetle grub) and worms that wriggle, all
 * scrolled with the farm so the layers line up across its edges.
 */
export function paintSides(view: View): void {
  const canvas = document.querySelector("#sides");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const rect = view.canvas.getBoundingClientRect();
  const left = rect.left, W = window.innerWidth, H = window.innerHeight;
  if (left < 4) { canvas.hidden = true; return; }
  canvas.hidden = false;
  if (!sides || sides.canvas !== canvas) sides = { canvas, ctx: canvas.getContext("2d")!, art: document.createElement("canvas"), key: "", left: 0, worms: [] };
  const s = view.cell * view.dpr, key = `${W}x${H}@${view.cell}:${view.dpr}`;
  if (key !== sides.key) {
    sides.key = key; sides.left = left;
    canvas.width = Math.round(W * view.dpr); canvas.height = Math.round(H * view.dpr);
    sides.worms = paintArt(sides.art, W * view.dpr, s, left * view.dpr);
  }
  const c = sides.ctx, sy = Math.round(view.scroll * s);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(sides.art, 0, sy, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  // Living bits: the sky's day and night, and the worms.
  c.setTransform(s, 0, 0, s, left * view.dpr, (SKY - view.scroll) * s);
  const k = night(view.time);
  if (k > 0) { c.fillStyle = `rgba(20,22,60,${k * 0.62})`; c.fillRect(-left / view.cell - 1, -SKY, W / view.cell + 2, SKY); }
  for (const w of sides.worms) worm(c, w.x, w.y, w.len, view.time + w.x);
}

/** The still part, drawn once per screen size. Returns where the worms live. */
function paintArt(art: HTMLCanvasElement, width: number, s: number, leftPx: number): Array<{ x: number; y: number; len: number; side: number }> {
  art.width = Math.ceil(width); art.height = Math.ceil((SKY + ROWS) * s);
  const c = art.getContext("2d")!;
  c.setTransform(s, 0, 0, s, leftPx, SKY * s);
  const span = leftPx / s + 1, x0 = -span, x1 = COLS + span;
  // Sky and hills.
  const sky = c.createLinearGradient(0, -SKY, 0, 0.3);
  sky.addColorStop(0, "#A6DDFF"); sky.addColorStop(0.7, P.sky); sky.addColorStop(1, "#E4F7FF");
  c.fillStyle = sky; c.fillRect(x0, -SKY, x1 - x0, SKY + 0.4);
  c.fillStyle = "rgba(168,229,138,0.7)";
  for (let x = x0; x < x1; x += 3.6) { c.beginPath(); c.ellipse(x, 0.05, 2.6, 0.55, 0, Math.PI, Math.PI * 2); c.fill(); }
  // Soil layers with the same waves as the farm's, so they meet at its edges.
  for (const [from, to, color] of BANDS) {
    c.beginPath(); c.moveTo(x0, from === 0 ? 0 : border(x0, from));
    for (let x = x0; x <= x1; x += 0.25) c.lineTo(x, from === 0 ? 0 : border(x, from));
    c.lineTo(x1, to + 0.4); c.lineTo(x0, to + 0.4); c.closePath();
    const g = c.createLinearGradient(0, from, 0, to); g.addColorStop(0, mix(color, "#FFFFFF", 0.08)); g.addColorStop(1, mix(color, "#3A2414", 0.35));
    c.fillStyle = g; c.fill();
  }
  c.fillStyle = "#3A3F7A"; c.fillRect(x0, ROWS - 1, x1 - x0, 1);
  const r = rng(77, 5);
  const area = (x1 - x0) * ROWS;
  for (let i = 0; i < area * 6; i++) {
    const x = x0 + r() * (x1 - x0), y = 0.2 + r() * (ROWS - 1.2);
    if (x > -0.05 && x < COLS + 0.05) continue;
    c.fillStyle = r() < 0.5 ? "rgba(40,24,12,0.28)" : "rgba(255,240,210,0.14)"; c.beginPath(); c.arc(x, y, 0.015 + r() * 0.03, 0, Math.PI * 2); c.fill();
  }
  // Grass along the top.
  c.fillStyle = P.grass; c.fillRect(x0, -0.02, x1 - x0, 0.35);
  c.lineWidth = 0.06; c.strokeStyle = INK; c.beginPath(); c.moveTo(x0, 0.33); c.lineTo(x1, 0.33); c.stroke();
  // Other creatures' homes, on whichever side there is room.
  const worms: Array<{ x: number; y: number; len: number; side: number }> = [];
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 0 : COLS, width = span - 1;
    if (width < 1.2) continue;
    const at = (k: number) => edge + side * (0.6 + k * width);
    for (let i = 0; i < 3; i++) {
      const wx = at(0.2 + r() * 0.6), wy = 2 + r() * (ROWS - 5);
      burrow(c, wx, wy, 1.4 + r());
      worms.push({ x: wx, y: wy, len: 1.2, side });
    }
    mole(c, at(0.5), 6.5 + r() * 2);
    seeds(c, at(0.3 + r() * 0.4), 3 + r() * 2);
    grub(c, at(0.25 + r() * 0.5), 12 + r() * 4);
    stones(c, at(0.5), 19 + r() * 3, r);
  }
  // Dim it, and fade it toward the screen's edges.
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = `rgba(20,10,4,${DIM})`; c.fillRect(0, SKY * s, art.width, art.height);
  return worms;
}

function burrow(c: Ctx, x: number, y: number, len: number): void {
  c.beginPath(); c.moveTo(x - len / 2, y);
  for (let k = 0; k <= 12; k++) c.lineTo(x - len / 2 + (k / 12) * len, y + Math.sin(k * 0.9) * 0.18);
  c.lineCap = "round"; c.lineWidth = 0.3; c.strokeStyle = "rgba(30,18,8,0.55)"; c.stroke();
  c.lineWidth = 0.22; c.strokeStyle = "#B8946A"; c.stroke();
}

function worm(c: Ctx, x: number, y: number, len: number, t: number): void {
  const head = Math.sin(t * 0.5) * 0.3;
  c.beginPath();
  for (let k = 0; k <= 10; k++) { const px = x - len / 2 + 0.2 + (k / 10) * (len - 0.4) + head * 0.3; c.lineTo(px, y + Math.sin(k * 0.9) * 0.18 + Math.sin(t * 3 + k * 0.8) * 0.03); }
  c.lineCap = "round"; c.lineWidth = 0.13; c.strokeStyle = INK; c.stroke();
  c.lineWidth = 0.08; c.strokeStyle = "#F29AA0"; c.stroke();
}

function mole(c: Ctx, x: number, y: number): void {
  c.beginPath(); c.ellipse(x, y, 0.75, 0.5, 0, 0, Math.PI * 2); c.fillStyle = "#B8946A"; c.fill(); c.lineWidth = 0.06; c.strokeStyle = "rgba(30,18,8,0.55)"; c.stroke();
  blob(c, x, y + 0.12, 0.42, 0.26, "#4A3A44", 0.05);
  blob(c, x + 0.36, y + 0.14, 0.1, 0.07, "#F29AA0", 0.03);
  c.lineWidth = 0.03; c.strokeStyle = INK; c.beginPath(); c.arc(x + 0.2, y + 0.05, 0.05, 0.2, Math.PI - 0.2); c.stroke();
  text(c, "z", x + 0.5, y - 0.3, 0.25, "#CFE3FF");
}

function seeds(c: Ctx, x: number, y: number): void {
  c.beginPath(); c.ellipse(x, y, 0.5, 0.3, 0, 0, Math.PI * 2); c.fillStyle = "#B8946A"; c.fill();
  for (let i = 0; i < 7; i++) blob(c, x - 0.3 + (i % 4) * 0.18, y + 0.05 - Math.floor(i / 4) * 0.12, 0.07, 0.045, "#E8C27A", 0.02, i);
}

function grub(c: Ctx, x: number, y: number): void {
  c.beginPath(); c.ellipse(x, y, 0.45, 0.32, 0, 0, Math.PI * 2); c.fillStyle = "#A07A52"; c.fill();
  c.beginPath(); c.arc(x, y, 0.2, 0.4, Math.PI * 1.7); c.lineWidth = 0.16; c.lineCap = "round"; c.strokeStyle = "#F7EBD0"; c.stroke();
  blob(c, x + 0.16, y - 0.12, 0.06, 0.06, "#C98A4A", 0.02);
}

function stones(c: Ctx, x: number, y: number, r: () => number): void {
  for (let i = 0; i < 4; i++) blob(c, x + (r() - 0.5) * 1.6, y + (r() - 0.5) * 1.2, 0.18 + r() * 0.2, 0.14 + r() * 0.1, "#8D8F96", 0.04, r() * 3);
}
