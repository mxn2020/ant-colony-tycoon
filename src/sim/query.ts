import { config } from "./config";
import type { Cell, GameState, Room } from "./types";

export function at(state: GameState, col: number, row: number): Cell | null {
  const cols = config.economy.cols;
  const last = config.soil.crystalRow;
  if (col < 0 || row < 0 || col >= cols || row > last) {
    return null;
  }
  return state.cells[row * cols + col] ?? null;
}

export function roomAt(state: GameState, col: number, row: number): Room | null {
  for (const room of state.rooms) {
    if (room.col === col && room.row === row) {
      return room;
    }
  }
  return null;
}

export function neighbors(state: GameState, col: number, row: number): Cell[] {
  const found: Cell[] = [];
  const spots = [
    at(state, col - 1, row),
    at(state, col + 1, row),
    at(state, col, row - 1),
    at(state, col, row + 1),
  ];
  for (const cell of spots) {
    if (cell) {
      found.push(cell);
    }
  }
  return found;
}

export function population(state: GameState): number {
  return state.workers + state.diggers + state.soldiers + state.jobs.length;
}

export function antTotal(state: GameState): number {
  return state.workers + state.diggers + state.soldiers;
}
