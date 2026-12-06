import { config } from "../sim/config";
import type { Cell, GameState } from "../sim/types";
import { cellDetails } from "./cells";
import { INK, mix, rng, type Ctx } from "./draw";
import { COLS, ROWS } from "./layout";

const P = config.palette;
const DARK = "#5E3B24";

const BANDS: Array<[number, number, string]> = [
  [0, 9, P.topsoil],
  [9, 17, P.clay],
  [17, 25, P.roots],
];

export function drawSoil(c: Ctx, state: GameState): void {
  for (const [from, to, color] of BANDS) {
    const g = c.createLinearGradient(0, from, 0, to);
    g.addColorStop(0, mix(color, "#FFFFFF", 0.06));
    g.addColorStop(1, mix(color, DARK, 0.4));
    c.fillStyle = g;
    c.fillRect(0, from, COLS, to - from + 0.02);
  }
  crystal(c);
  for (const cell of state.cells) {
    if (cell.row >= ROWS - 1) {
      continue;
    }
    if (cell.dug && cell.row > 0) {
      continue;
    }
    speckle(c, cell);
    if (cell.row > 0) {
      cellDetails(c, cell);
    }
  }
}

function speckle(c: Ctx, cell: Cell): void {
  const r = rng(cell.col, cell.row);
  c.lineWidth = 0.012;
  for (let i = 0; i < 11; i += 1) {
    const x = cell.col + 0.08 + r() * 0.84;
    const y = cell.row + 0.08 + r() * 0.84;
    const s = 0.018 + r() * 0.04;
    const k = i % 3;
    c.fillStyle = k === 0 ? "rgba(63,42,26,0.32)" : k === 1 ? "rgba(255,240,210,0.16)" : "rgba(94,59,36,0.4)";
    c.beginPath();
    if (k === 2) {
      c.ellipse(x, y, s * 1.6, s, r() * 3, 0, Math.PI * 2);
    } else {
      c.arc(x, y, s, 0, Math.PI * 2);
    }
    c.fill();
  }
  if (cell.row > 0) {
    c.strokeStyle = "rgba(63,42,26,0.12)";
    c.strokeRect(cell.col + 0.01, cell.row + 0.01, 0.98, 0.98);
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
