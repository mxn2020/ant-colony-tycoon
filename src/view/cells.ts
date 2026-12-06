import { config } from "../sim/config";
import type { Cell } from "../sim/types";
import { blob, INK, rng, rr, type Ctx } from "./draw";

const P = config.palette;

/** Per-cell soil details: roots, stones, food pockets, treasure, queue outline, cracks. */
export function cellDetails(c: Ctx, cell: Cell): void {
  const r = rng(cell.col * 3 + 1, cell.row * 5 + 2);
  const x = cell.col;
  const y = cell.row;
  if (cell.layer === "roots" && r() < 0.55) {
    veins(c, x, y, r);
  }
  if (cell.kind === "rock") {
    stone(c, x, y, r);
  } else if (cell.kind === "food") {
    pocket(c, x, y);
  } else if (cell.kind === "treasure") {
    gem(c, x, y, cell.col + cell.row);
  }
  if (cell.progress > 0) {
    cracks(c, x, y, Math.min(1, cell.progress / Math.max(1, cell.hardness)), r);
  }
  if (cell.queued) {
    queued(c, x, y);
  }
}

function veins(c: Ctx, x: number, y: number, r: () => number): void {
  for (let k = 0; k < 1; k += 1) {
    const sy = y + 0.15 + r() * 0.7;
    c.beginPath();
    c.moveTo(x, sy);
    c.bezierCurveTo(x + 0.3, sy - 0.25 + r() * 0.5, x + 0.65, sy + 0.25 - r() * 0.5, x + 1, y + 0.15 + r() * 0.7);
    c.lineCap = "round";
    c.lineWidth = 0.09;
    c.strokeStyle = "rgba(63,42,26,0.5)";
    c.stroke();
    c.lineWidth = 0.045;
    c.strokeStyle = "#4C9A4C";
    c.stroke();
  }
}

function stone(c: Ctx, x: number, y: number, r: () => number): void {
  c.beginPath();
  rr(c, x + 0.14, y + 0.2, 0.72, 0.6, 0.26);
  const g = c.createLinearGradient(x, y + 0.2, x, y + 0.8);
  g.addColorStop(0, "#A3A5AD");
  g.addColorStop(1, P.rock);
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 0.06;
  c.strokeStyle = INK;
  c.stroke();
  blob(c, x + 0.34, y + 0.35, 0.1, 0.05, "rgba(255,255,255,0.4)", 0, -0.4);
  blob(c, x + 0.76 + r() * 0.05, y + 0.76, 0.07, 0.06, "#8D8F96", 0.04);
}

function pocket(c: Ctx, x: number, y: number): void {
  blob(c, x + 0.5, y + 0.55, 0.32, 0.24, "#3A2414", 0.05);
  const grains: Array<[number, number]> = [[0.4, 0.58], [0.58, 0.6], [0.5, 0.48], [0.66, 0.5], [0.34, 0.5]];
  for (const [gx, gy] of grains) {
    blob(c, x + gx, y + gy, 0.07, 0.06, P.food, 0.03);
  }
}

function gem(c: Ctx, x: number, y: number, seed: number): void {
  const cx = x + 0.5;
  const cy = y + 0.52;
  c.beginPath();
  c.moveTo(cx, cy - 0.26);
  c.lineTo(cx + 0.22, cy - 0.04);
  c.lineTo(cx, cy + 0.26);
  c.lineTo(cx - 0.22, cy - 0.04);
  c.closePath();
  c.fillStyle = seed % 2 === 0 ? "#6FE0FF" : P.jelly;
  c.fill();
  c.lineWidth = 0.055;
  c.lineJoin = "round";
  c.strokeStyle = INK;
  c.stroke();
  c.beginPath();
  c.moveTo(cx - 0.22, cy - 0.04);
  c.lineTo(cx + 0.22, cy - 0.04);
  c.lineWidth = 0.025;
  c.stroke();
  blob(c, cx - 0.06, cy - 0.12, 0.04, 0.025, "rgba(255,255,255,0.8)", 0);
}

function cracks(c: Ctx, x: number, y: number, ratio: number, r: () => number): void {
  const stage = Math.ceil(ratio * 4);
  c.lineCap = "round";
  c.lineJoin = "round";
  for (let k = 0; k < stage; k += 1) {
    const a = r() * Math.PI * 2;
    let px = x + 0.5;
    let py = y + 0.5;
    c.beginPath();
    c.moveTo(px, py);
    for (let s = 0; s < 3; s += 1) {
      px += Math.cos(a + (r() - 0.5)) * 0.2;
      py += Math.sin(a + (r() - 0.5)) * 0.2;
      c.lineTo(Math.max(x + 0.04, Math.min(x + 0.96, px)), Math.max(y + 0.04, Math.min(y + 0.96, py)));
    }
    c.lineWidth = 0.05;
    c.strokeStyle = "rgba(40,24,12,0.75)";
    c.stroke();
  }
}

function queued(c: Ctx, x: number, y: number): void {
  c.beginPath();
  rr(c, x + 0.06, y + 0.06, 0.88, 0.88, 0.16);
  c.fillStyle = "rgba(255,243,214,0.2)";
  c.fill();
  c.setLineDash([0.13, 0.09]);
  c.lineWidth = 0.09;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 0.05;
  c.strokeStyle = P.queued;
  c.stroke();
  c.setLineDash([]);
}
