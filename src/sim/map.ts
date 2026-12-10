import { config } from "./config";
import { hashSeed, mulberry32 } from "./rng";
import type { Cell, GameState, LayerName } from "./types";
import { ANT_TYPES, SAVE_VERSION, type AntType } from "./types";

const NONE = Object.fromEntries(ANT_TYPES.map((t) => [t, 0])) as Record<AntType, number>;

function layerOf(row: number): { name: LayerName; hardness: number; level: number } {
  if (row <= 0) {
    return { name: "surface", hardness: 0, level: 1 };
  }
  if (row >= config.soil.crystalRow) {
    return { name: "crystal", hardness: 9999, level: 99 };
  }
  for (const layer of config.soil.layers) {
    if (row >= layer.from && row <= layer.to) {
      return { name: layer.name as LayerName, hardness: layer.hardness, level: layer.level };
    }
  }
  return { name: "crystal", hardness: 9999, level: 99 };
}

export function createGame(now: number): GameState {
  const eco = config.economy;
  const rand = mulberry32(hashSeed(eco.seed));
  const cells: Cell[] = [];
  for (let row = 0; row <= config.soil.crystalRow; row += 1) {
    for (let col = 0; col < eco.cols; col += 1) {
      const layer = layerOf(row);
      const cell: Cell = {
        col,
        row,
        layer: layer.name,
        kind: row === 0 ? "grass" : row >= config.soil.crystalRow ? "crystal" : "dirt",
        hardness: layer.hardness,
        dug: row === 0,
        progress: 0,
        treasure: null,
        pocket: 0,
        queued: false,
      };
      cells.push(cell);
    }
  }
  const state: GameState = {
    version: SAVE_VERSION,
    food: eco.startFood,
    jelly: 0,
    ants: { ...NONE, worker: 2, digger: 1 },
    hatched: { ...NONE, worker: 2, digger: 1 },
    scoutClock: 0,
    announced: 1,
    cells,
    rooms: [{ id: 1, type: "nursery", col: 5, row: 1, level: 1, damagedUntil: 0 }],
    nextRoomId: 2,
    jobs: [],
    selected: "worker",
    digMode: false,
    queen: { appetite: 0, brood: 0, call: 0, armor: 0, rest: 0, spirit: 0 },
    trails: 0,
    mandibles: 0,
    rockBreakers: false,
    colonyLevel: 1,
    raidNumber: 0,
    rearSeen: -1,
    nextRaidAt: eco.firstRaidSeconds,
    warning: 0,
    raid: null,
    activeMs: 0,
    treasures: [],
    quests: [],
    questDay: "",
    streak: 0,
    lastStreak: "",
    streakClaimed: "",
    tutorial: 0,
    briefed: false,
    stats: { dug: 0, raidsWon: 0, chambers: 1, bosses: 0 },
    trip: null,
    trips: 0,
    aphids: 0,
    dew: 0,
    milkings: 0,
    savedAt: now,
    offlineFood: 0,
    showWelcome: false,
    toast: "",
    toastUntil: 0,
    panel: "",
    buildCol: -1,
    buildRow: -1,
    waste: false,
    nowMs: now,
    resetArm: false,
    mute: false,
    music: 0.4,
    sfx: 0.5,
  };
  carveStart(state);
  sprinkle(state, rand);
  return state;
}

function carveStart(state: GameState): void {
  const col = config.economy.tunnelCol;
  for (let row = 1; row <= 5; row += 1) {
    openCell(state, col, row);
  }
  openCell(state, 5, 1);
}

function openCell(state: GameState, col: number, row: number): void {
  const cell = state.cells[row * config.economy.cols + col];
  if (!cell) {
    return;
  }
  cell.dug = true;
  cell.progress = cell.hardness;
  state.stats.dug += 1;
}

function sprinkle(state: GameState, rand: () => number): void {
  const names = [...config.treasures.names];
  let nameIndex = 0;
  for (const layer of config.soil.layers) {
    const spots = openSpots(state, layer.from, layer.to);
    shuffle(spots, rand);
    for (let i = 0; i < 4 && i < spots.length; i += 1) {
      const cell = spots[i];
      if (!cell) {
        continue;
      }
      cell.kind = "treasure";
      cell.treasure = names[nameIndex] ?? "Relic";
      nameIndex += 1;
    }
    for (let i = 4; i < 6 && i < spots.length; i += 1) {
      const cell = spots[i];
      if (!cell) {
        continue;
      }
      cell.kind = "food";
      const pocketIndex = layer.level === 1 ? 0 : layer.level === 3 ? 1 : 2;
      cell.pocket = config.economy.pocket[pocketIndex] ?? 15;
    }
  }
  const deep = openSpots(state, 17, 24).filter((cell) => cell.kind === "dirt");
  shuffle(deep, rand);
  for (let i = 0; i < 8 && i < deep.length; i += 1) {
    const cell = deep[i];
    if (!cell) {
      continue;
    }
    cell.kind = "rock";
    cell.hardness = config.soil.rockHardness;
  }
}

function openSpots(state: GameState, from: number, to: number): Cell[] {
  const tunnel = config.economy.tunnelCol;
  return state.cells.filter((cell) => {
    return cell.row >= from && cell.row <= to && cell.col !== tunnel && !cell.dug;
  });
}

function shuffle(list: Cell[], rand: () => number): void {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const a = list[i];
    const b = list[j];
    if (!a || !b) {
      continue;
    }
    list[i] = b;
    list[j] = a;
  }
}
