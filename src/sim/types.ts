export const SAVE_VERSION = 2;

export const ANT_TYPES = ["worker", "digger", "soldier", "nurse", "leafcutter", "fire", "bullet", "scout"] as const;
export type AntType = (typeof ANT_TYPES)[number];
/** Enemy kinds from config/raids.json. */
export type EnemyKind = "spider" | "termite" | "beetle" | "scorpion" | "wasp" | "boss";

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
  kind: EnemyKind;
  name: string;
  armor: number;
  hp: number;
  maxHp: number;
  attack: number;
  flying: boolean;
  boss: boolean;
}

export interface Raid {
  enemies: Enemy[];
  /** This raid's twist ("" none, a raider kind it leans to, or "rear"), and the back-tunnel group still to come and when (raid seconds). */
  twist?: string; rear?: Enemy[]; rearAt?: number;
  /** The defenders' shared stamina: when it runs out, the raid is lost. */
  guardHp: number;
  guardMax: number;
  traps: number;
  callLeft: number;
  callCool: number;
  elapsed: number;
  outcome: "" | "win" | "lose";
  jelly: number;
  food: number;
  /** Food the raiders carried off on a loss. */
  stolen: number;
  /** On a loss: fighters that fell, and fungus farms trampled. */
  fallen?: number; trampled?: number;
  /** What to do better next time, shown on a loss. */
  tip: string;
}

/** A foraging trip under way (`left` > 0) or home and waiting to be unloaded (`left` = 0): who went, and what they bring. */
export interface Trip {
  id: string;
  left: number;
  total: number;
  ants: Partial<Record<AntType, number>>;
  food: number;
  jelly: number;
  treasure: string | null;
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
  /** Grown ants of each type (eggs still in the nursery are in `jobs`). */
  ants: Record<AntType, number>;
  hatched: Record<AntType, number>;
  /** Seconds toward the scouts' next jelly drop. */
  scoutClock: number;
  /** The highest colony level whose new ant was already announced. */
  announced: number;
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
  /** The raids-won count at which a back-tunnel group was last seen (a lost rear raid comes back, and then the forecast counts that group); -1 none. */
  rearSeen: number;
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
  /** The foraging trip out (or home and waiting), and the trips made. */
  trip: Trip | null;
  trips: number;
  /** The aphid ranch on the surface: the herd, how full of honeydew it is (0 to 1), and the times it was milked. */
  aphids: number;
  dew: number;
  milkings: number;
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
