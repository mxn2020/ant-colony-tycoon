import { ANTS, config } from "./config";
import { createGame } from "./map";
import { bump, noteTreasure, toast } from "./meta";
import { emit } from "./events";
import { freeSideCell, neighbors, population, roomAt } from "./query";
import { closeRaid, fighterCount, placeTrap, useCall } from "./raid";
import {
  freeNursery,
  hatchCost,
  hatchSeconds,
  isRoomId,
  layerOpen,
  popCap,
  roomCost,
  soldierCap,
} from "./rules";
import type { AntType, Cell, GameState, RoomType } from "./types";

export function say(state: GameState, text: string): string {
  emit({ k: "no" });
  if (text) {
    toast(state, text);
  }
  return text;
}

export function toggleDig(state: GameState, cell: Cell): string {
  if (cell.row >= config.soil.crystalRow) {
    return say(state, config.texts.crystal);
  }
  if (cell.row <= 0 || cell.dug) {
    return "";
  }
  if (!layerOpen(state, cell.row)) {
    return say(state, config.texts.locked);
  }
  const touches = neighbors(state, cell.col, cell.row).some((near) => near.dug);
  if (!touches) {
    return say(state, "Dig next to a tunnel");
  }
  cell.queued = !cell.queued;
  if (cell.queued && state.tutorial === 0) {
    state.tutorial = 1;
  }
  return "";
}

export function queueLine(state: GameState, cell: Cell): void {
  let row = cell.row;
  for (let i = 0; i < 3; i += 1) {
    const next = state.cells.find((item) => item.col === cell.col && item.row === row);
    if (!next) {
      break;
    }
    toggleDig(state, next);
    row += 1;
  }
}

export function tryHatch(state: GameState, type: AntType): string {
  const block = hatchBlock(state, type);
  if (block) {
    return say(state, block);
  }
  const room = freeNursery(state);
  const cost = hatchCost(state, type);
  state.food -= cost;
  state.hatched[type] += 1;
  state.jobs.push({
    type,
    left: hatchSeconds(state, type, room),
    roomId: room ? room.id : -1,
  });
  if (state.tutorial === 1 && type === "worker") {
    state.tutorial = 2;
  }
  bump(state, "hatch", 1);
  if (ANTS[type].fighter) {
    bump(state, "soldiers", 1);
    if (state.tutorial === 3) state.tutorial = 4;
  }
  return "";
}

/** Why an ant can't hatch right now, or "" when it can. The hatch buttons show the same reason. */
export function hatchBlock(state: GameState, type: AntType): string {
  const spec = ANTS[type];
  if (state.colonyLevel < spec.level) {
    return config.texts.antLocked.replace("{n}", String(spec.level));
  }
  if (!freeNursery(state)) {
    return config.texts.nurseryFull;
  }
  if (!spec.fighter && population(state) >= popCap(state)) {
    return config.texts.dorm;
  }
  const fighters = fighterCount(state) + state.jobs.filter((job) => ANTS[job.type].fighter).length;
  if (spec.fighter && fighters >= soldierCap(state)) {
    return config.texts.barracks;
  }
  if (state.food < hatchCost(state, type)) {
    return config.texts.poor;
  }
  return "";
}

export function tryBuild(state: GameState, type: RoomType): string {
  const cell = state.cells.find((item) => item.col === state.buildCol && item.row === state.buildRow);
  if (!cell || !cell.dug) {
    return say(state, "Dig that cell first");
  }
  if (cell.col === config.economy.tunnelCol) {
    return say(state, config.texts.tunnel);
  }
  const existing = roomAt(state, cell.col, cell.row);
  if (existing && existing.type !== type) {
    return say(state, config.texts.occupied);
  }
  if (existing && existing.level >= config.rooms[type].maxLevel) {
    return say(state, config.texts.maxed);
  }
  if (!existing && roomAt(state, cell.col, cell.row)) {
    return say(state, config.texts.occupied);
  }
  const cost = roomCost(state, type, existing);
  if (state.food < cost) {
    return say(state, config.texts.poor);
  }
  state.food -= cost;
  emit({ k: "built", col: cell.col, row: cell.row, up: !!existing });
  if (existing) {
    existing.level += 1;
  } else {
    state.rooms.push({
      id: state.nextRoomId,
      type,
      col: cell.col,
      row: cell.row,
      level: 1,
      damagedUntil: 0,
    });
    state.nextRoomId += 1;
    state.stats.chambers += 1;
    bump(state, "build", 1);
  }
  if (state.tutorial === 2 && type === "store") {
    state.tutorial = 3;
  }
  state.panel = "";
  return "";
}

export function finishDig(state: GameState, cell: Cell): void {
  cell.dug = true;
  cell.queued = false;
  cell.progress = cell.hardness;
  state.stats.dug += 1;
  emit({ k: "dug", col: cell.col, row: cell.row, food: cell.pocket });
  if (cell.treasure) emit({ k: "treasure", col: cell.col, row: cell.row });
  if (cell.pocket > 0) {
    state.food += cell.pocket;
    bump(state, "earn", cell.pocket);
    cell.pocket = 0;
  }
  if (cell.treasure) {
    noteTreasure(state, cell.treasure);
  }
}

/** The Build button: the spot last tapped if it can still take a chamber, else the first free side tunnel, else a pointer to dig one. */
export function buildHere(state: GameState): void {
  const cell = state.cells.find((c) => c.col === state.buildCol && c.row === state.buildRow);
  if (cell && cell.dug && cell.row >= 1 && cell.col !== config.economy.tunnelCol) { state.panel = "build"; return; }
  const free = freeSideCell(state);
  if (!free) { say(state, config.texts.digSideFirst); return; }
  openBuild(state, free.col, free.row);
}

export function openBuild(state: GameState, col: number, row: number): void {
  if (col === config.economy.tunnelCol) {
    say(state, config.texts.tunnel);
    return;
  }
  state.buildCol = col;
  state.buildRow = row;
  state.panel = "build";
}

export function rally(state: GameState): string {
  return say(state, useCall(state));
}

export function trap(state: GameState): string {
  return say(state, placeTrap(state));
}

export function dismissRaid(state: GameState): void {
  closeRaid(state);
}

export function resetGame(state: GameState, now: number): void {
  const fresh = createGame(now);
  Object.assign(state, fresh);
}

export function buildType(value: string): RoomType | null {
  if (isRoomId(value)) {
    return value;
  }
  return null;
}
