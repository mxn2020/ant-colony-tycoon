import { ANTS, config } from "./config";
import { ANT_TYPES, type AntType, type Cell, type GameState, type Room } from "./types";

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

/** The first dug side tunnel with no chamber yet: where Build goes when no spot was tapped. */
export function freeSideCell(state: GameState): Cell | null {
  return state.cells.find((c) => c.dug && c.row >= 1 && c.row < config.soil.crystalRow && c.col !== config.economy.tunnelCol && !roomAt(state, c.col, c.row)) ?? null;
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

export function antTotal(state: GameState): number {
  return Object.values(state.ants).reduce((n, k) => n + k, 0);
}

/**
 * The colony's crowd that needs room: every ant and egg except the fighters, who live by the queen and in the barracks
 * (see soldierCap). Fighters never compete with workers for space, so a raid can always be met.
 */
export function population(state: GameState): number {
  const fighters = (t: AntType) => !!ANTS[t].fighter;
  return ANT_TYPES.reduce((n, t) => n + (fighters(t) ? 0 : state.ants[t] + (state.trip?.ants[t] ?? 0)), 0) + state.jobs.filter((j) => !fighters(j.type)).length;
}
