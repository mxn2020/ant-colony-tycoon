import { config, type QueenId } from "./config";
import { bump } from "./meta";
import { mandibleCost, queenCost, trailCost } from "./rules";
import { say } from "./actions";
import type { Cell, GameState } from "./types";

export function tryQueen(state: GameState, id: QueenId): string {
  const level = state.queen[id] ?? 0;
  const cost = queenCost(id, level);
  if (cost === null) {
    return say(state, config.texts.maxed);
  }
  if (state.jelly < cost) {
    return say(state, config.texts.noJelly);
  }
  state.jelly -= cost;
  state.queen[id] = level + 1;
  bump(state, "jelly", 1);
  return "";
}

export function tryTrail(state: GameState): string {
  const cost = trailCost(state);
  if (cost === null) {
    return say(state, config.texts.maxed);
  }
  if (state.food < cost) {
    return say(state, config.texts.poor);
  }
  state.food -= cost;
  state.trails += 1;
  return "";
}

export function tryMandible(state: GameState): string {
  const cost = mandibleCost(state);
  if (cost === null) {
    return say(state, config.texts.maxed);
  }
  if (state.food < cost) {
    return say(state, config.texts.poor);
  }
  state.food -= cost;
  state.mandibles += 1;
  return "";
}

export function tryRocks(state: GameState): string {
  if (state.rockBreakers) {
    return say(state, config.texts.maxed);
  }
  if (state.food < config.economy.rockBreakerCost) {
    return say(state, config.texts.poor);
  }
  state.food -= config.economy.rockBreakerCost;
  state.rockBreakers = true;
  for (const cell of state.cells) {
    softenRock(cell);
  }
  return "";
}

function softenRock(cell: Cell): void {
  if (cell.kind !== "rock" || cell.dug) {
    return;
  }
  for (const layer of config.soil.layers) {
    if (cell.row >= layer.from && cell.row <= layer.to) {
      cell.hardness = layer.hardness;
    }
  }
}
