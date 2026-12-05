export const SAVE_VERSION = 1;

export type AntType = "worker" | "digger" | "soldier";

export type LayerName = "surface" | "topsoil" | "clay" | "roots" | "crystal";

export type RoomType = "nursery" | "store" | "farm" | "dorm" | "barracks" | "vault";

export interface Cell {
  col: number;
  row: number;
  layer: LayerName;
  kind: "grass" | "dirt" | "rock" | "food" | "treasure" | "crystal";
  hardness: number;
  dug: boolean;
  progress: number;
  treasure: string | null;
  pocket: number;
  queued: boolean;
}

export interface Room {
  id: number;
  type: RoomType;
  col: number;
  row: number;
  level: number;
  damagedUntil: number;
}

export interface HatchJob {
  type: AntType;
  left: number;
  roomId: number;
}

export interface Enemy {
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  flying: boolean;
  boss: boolean;
}

export interface Raid {
  enemies: Enemy[];
  soldierHp: number;
  soldierMax: number;
  traps: number;
  callLeft: number;
  callCool: number;
  elapsed: number;
  outcome: "" | "win" | "lose";
  jelly: number;
  food: number;
}

export interface Quest {
  id: string;
  need: number;
  have: number;
  text: string;
  claimed: boolean;
}

export interface GameState {
  version: number;
  food: number;
  jelly: number;
  workers: number;
  diggers: number;
  soldiers: number;
  hatched: Record<AntType, number>;
  cells: Cell[];
  rooms: Room[];
  nextRoomId: number;
  jobs: HatchJob[];
  selected: AntType;
  digMode: boolean;
  queen: Record<string, number>;
  trails: number;
  mandibles: number;
  rockBreakers: boolean;
  colonyLevel: number;
  raidNumber: number;
  nextRaidAt: number;
  warning: number;
  raid: Raid | null;
  activeMs: number;
  treasures: string[];
  quests: Quest[];
  questDay: string;
  streak: number;
  lastStreak: string;
  streakClaimed: string;
  tutorial: number;
  briefed: boolean;
  stats: { dug: number; raidsWon: number; chambers: number; bosses: number };
  savedAt: number;
  offlineFood: number;
  showWelcome: boolean;
  toast: string;
  toastUntil: number;
  panel: string;
  buildCol: number;
  buildRow: number;
  waste: boolean;
  nowMs: number;
  resetArm: boolean;
  mute: boolean;
  music: number;
  sfx: number;
}
