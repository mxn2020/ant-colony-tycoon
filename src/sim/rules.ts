import { config, type QueenId, type RoomId } from "./config";
import { antTotal, population, roomAt } from "./query";
import type { AntType, GameState, Room, RoomType } from "./types";

export function queenLevel(state: GameState): number {
  const levels = Object.values(state.queen).reduce((sum, n) => sum + n, 0);
  return Math.floor(levels / 3);
}

export function popCap(state: GameState): number {
  const eco = config.economy;
  const dorms = state.rooms.filter((room) => room.type === "dorm").length;
  const spirit = state.queen.spirit ?? 0;
  return eco.popBase + dorms * config.rooms.dorm.pop + queenLevel(state) * eco.popPerQueen + spirit * eco.spiritPop;
}

export function soldierCap(state: GameState): number {
  let homes = 0;
  for (const room of state.rooms) {
    if (room.type === "barracks") {
      homes += room.level * config.rooms.barracks.housing;
    }
  }
  return homes;
}

export function storageCap(state: GameState): number {
  let extra = 0;
  for (const room of state.rooms) {
    if (room.type === "store") {
      extra += room.level * config.rooms.store.storage;
    }
  }
  return config.economy.baseStorage + extra;
}

export function hatchSlots(state: GameState): number {
  const nurseries = state.rooms.filter((room) => room.type === "nursery").length;
  const extra = (state.queen.brood ?? 0) >= 4 ? 1 : 0;
  return nurseries + extra;
}

export function freeNursery(state: GameState): Room | null {
  const used = new Set(state.jobs.map((job) => job.roomId));
  for (const room of state.rooms) {
    if (room.type === "nursery" && !used.has(room.id)) {
      return room;
    }
  }
  return null;
}

export function hatchCost(state: GameState, type: AntType): number {
  const spec = config.ants[type];
  return spec.hatchBase * spec.hatchGrowth ** state.hatched[type];
}

export function hatchSeconds(state: GameState, type: AntType, room: Room | null): number {
  const spec = config.ants[type];
  const level = room ? room.level : 1;
  const nurseryCut = (level - 1) * config.economy.hatchCutPerLevel;
  const broodCut = (state.queen.brood ?? 0) * config.economy.broodCut;
  return spec.hatchSeconds * Math.max(0.4, 1 - nurseryCut) * Math.max(0.4, 1 - broodCut);
}

export function foodPerSecond(state: GameState): number {
  const eco = config.economy;
  let workerFood = 0;
  if (state.workers > 0) {
    if (state.trails <= 0) {
      workerFood = state.workers * config.ants.worker.foodPerSecond * eco.trailExtra;
    } else {
      const full = Math.min(state.workers, state.trails * eco.trailSize);
      const extra = state.workers - full;
      workerFood = (full + extra * eco.trailExtra) * config.ants.worker.foodPerSecond;
    }
  }
  let farms = 0;
  for (const room of state.rooms) {
    if (room.type === "farm" && room.damagedUntil <= state.activeMs) {
      farms += room.level * config.rooms.farm.foodPerSecond;
    }
  }
  const appetite = 1 + (state.queen.appetite ?? 0) * eco.appetiteBonus;
  const colony = 1 + (state.colonyLevel - 1) * eco.colonyFoodBonus;
  const treasure = 1 + Math.floor(state.treasures.length / eco.treasureStep) * eco.treasureBonus;
  const vault = state.rooms.some((room) => room.type === "vault") ? 1 : 0;
  const vaultBonus = vault > 0 ? treasure : 1;
  return (workerFood + farms) * appetite * colony * vaultBonus;
}

export function digPower(state: GameState): number {
  const mandible = 1 + state.mandibles * config.economy.mandibleBonus;
  const diggers = state.diggers * config.ants.digger.digPower * mandible;
  const help = state.workers * config.economy.idleWorkerDig * mandible;
  return diggers + help;
}

export function layerOpen(state: GameState, row: number): boolean {
  for (const layer of config.soil.layers) {
    if (row >= layer.from && row <= layer.to) {
      return state.colonyLevel >= layer.level;
    }
  }
  return row <= 0;
}

export function roomCost(state: GameState, type: RoomType, room: Room | null): number {
  const spec = config.rooms[type];
  if (room) {
    return spec.base * spec.growth ** room.level;
  }
  if (type === "dorm") {
    const count = state.rooms.filter((item) => item.type === "dorm").length;
    return spec.base * spec.growth ** count;
  }
  if (type === "nursery") {
    const count = state.rooms.filter((item) => item.type === "nursery").length;
    return spec.base * spec.growth ** Math.max(0, count - 1);
  }
  return spec.base;
}

export function queenCost(id: QueenId, level: number): number | null {
  const costs = config.queen[id].costs;
  return costs[level] ?? null;
}

export function trailCost(state: GameState): number | null {
  return config.economy.trailCosts[state.trails] ?? null;
}

export function mandibleCost(state: GameState): number | null {
  if (state.mandibles >= config.economy.mandibleMax) {
    return null;
  }
  return config.economy.mandibleBase * config.economy.mandibleGrowth ** state.mandibles;
}

export function occupied(state: GameState, col: number, row: number): boolean {
  return roomAt(state, col, row) !== null;
}

export function attackBonus(state: GameState): number {
  let bonus = 1;
  for (const room of state.rooms) {
    if (room.type === "barracks") {
      bonus += room.level * config.rooms.barracks.attack;
    }
  }
  return bonus;
}

export function offlineCap(state: GameState): number {
  const step = config.rest.steps[state.queen.rest ?? 0] ?? config.rest.steps[0];
  return step ? step.cap : 7200;
}

export function offlineEff(state: GameState): number {
  const step = config.rest.steps[state.queen.rest ?? 0] ?? config.rest.steps[0];
  return step ? step.eff : 0.5;
}

export function callCooldown(state: GameState): number {
  const cut = (state.queen.call ?? 0) * config.economy.callCooldownCut;
  return Math.max(8, config.economy.callCooldown - cut);
}

export function isRoomId(value: string): value is RoomId {
  return value in config.rooms;
}

export function countAnts(state: GameState): number {
  return antTotal(state);
}

export function countPop(state: GameState): number {
  return population(state);
}
