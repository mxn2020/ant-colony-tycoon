import { config } from "../sim/config";
import { layerOpen } from "../sim/rules";
import type { GameState } from "../sim/types";
import { INK, rr, text, type Ctx } from "./draw";
import { COLS, ROWS } from "./layout";

/**
 * What the player can do in the soil, shown on it: soft corner brackets on every cell that can be dug next (it touches a
 * tunnel and its layer is open), and each locked layer dimmed with a sign saying which colony level opens it.
 */
export function drawFrontier(c: Ctx, state: GameState, t: number): void {
  const dug = (col: number, row: number) => col >= 0 && col < COLS && row >= 0 && row < ROWS && !!state.cells[row * COLS + col]?.dug;
  const a = 0.22 + Math.sin(t * 2.5) * 0.08;
  c.strokeStyle = `rgba(255,243,214,${a})`; c.lineWidth = 0.05; c.lineCap = "round";
  for (const cell of state.cells) {
    const { col, row } = cell;
    if (cell.dug || cell.queued || row <= 0 || row >= ROWS - 1 || !layerOpen(state, row)) continue;
    if (!(dug(col - 1, row) || dug(col + 1, row) || dug(col, row - 1) || dug(col, row + 1))) continue;
    const k = 0.2, x0 = col + 0.12, y0 = row + 0.12, x1 = col + 0.88, y1 = row + 0.88;
    c.beginPath();
    c.moveTo(x0, y0 + k); c.lineTo(x0, y0); c.lineTo(x0 + k, y0);
    c.moveTo(x1 - k, y0); c.lineTo(x1, y0); c.lineTo(x1, y0 + k);
    c.moveTo(x1, y1 - k); c.lineTo(x1, y1); c.lineTo(x1 - k, y1);
    c.moveTo(x0 + k, y1); c.lineTo(x0, y1); c.lineTo(x0, y1 - k);
    c.stroke();
  }
  for (const layer of config.soil.layers) {
    if (state.colonyLevel >= layer.level) continue;
    const top = layer.from, h = layer.to - layer.from + 1;
    c.fillStyle = "rgba(20,10,4,0.38)"; c.fillRect(0, top, COLS, h);
    // Diagonal hatching, like a sealed-off zone.
    c.save(); c.beginPath(); c.rect(0, top, COLS, h); c.clip();
    c.strokeStyle = "rgba(20,10,4,0.25)"; c.lineWidth = 0.08;
    c.beginPath(); for (let x = -h; x < COLS; x += 0.6) { c.moveTo(x, top + h); c.lineTo(x + h, top); } c.stroke();
    c.restore();
    const cx = COLS / 2, cy = top + 0.7;
    c.beginPath(); rr(c, cx - 2.3, cy - 0.34, 4.6, 0.68, 0.34); c.fillStyle = "rgba(40,24,12,0.85)"; c.fill();
    c.lineWidth = 0.05; c.strokeStyle = INK; c.stroke();
    text(c, `🔒 ${config.texts.layerLock.replace("{n}", String(layer.level))}`, cx, cy + 0.02, 0.32, "#FFF3D6");
  }
}
