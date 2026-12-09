import { config } from "../sim/config";
import type { View } from "./types";

export const SKY = 1.5;
export const COLS = config.economy.cols;
export const ROWS = config.soil.crystalRow + 1;
export const TUNNEL = config.economy.tunnelCol;
/** Row of the queen's chamber at the foot of the starting tunnel. */
export const QUEEN_ROW = 5;

export function maxScroll(view: View): number {
  return Math.max(0, SKY + ROWS - view.h / Math.max(1, view.cell));
}

/** Screen position (relative to the canvas) to a point of the world, in cells (the sky above the grass is negative). */
export function screenToWorld(view: View, x: number, y: number): { x: number; y: number } | null {
  if (view.cell < 1) {
    return null;
  }
  return { x: x / view.cell, y: y / view.cell + view.scroll - SKY };
}

/** Screen position (relative to the canvas) to grid cell, same indexing as the sim: row * cols + col. */
export function screenToGrid(view: View, x: number, y: number): { col: number; row: number } | null {
  if (view.cell < 1) {
    return null;
  }
  const col = Math.floor(x / view.cell);
  const row = Math.floor((y / view.cell + view.scroll) - SKY);
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) {
    return null;
  }
  return { col, row };
}
