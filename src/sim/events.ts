/**
 * What just happened in the colony, for the sound and the pictures: a short list the frame empties once it has shown it.
 * It is not part of the save; the simulation only appends.
 */
export type ColonyEvent =
  | { k: "dug"; col: number; row: number; food: number }
  | { k: "hatched"; type: import("./types").AntType }
  | { k: "unlock"; type: import("./types").AntType } | { k: "jelly"; n: number }
  | { k: "built"; col: number; row: number; up: boolean }
  | { k: "treasure"; col: number; row: number }
  | { k: "level"; level: number }
  | { k: "raid" } | { k: "won" } | { k: "lost" } | { k: "quest" } | { k: "no" } | { k: "call" } | { k: "trap" }
  | { k: "tripOut" } | { k: "tripHome" } | { k: "tripLoot"; food: number; jelly: number }
  | { k: "ranchOpen" } | { k: "dewFull" } | { k: "milk"; food: number; jelly: number } | { k: "aphid" };
export const events: ColonyEvent[] = [];
export const emit = (e: ColonyEvent): void => { if (events.length < 64) events.push(e); };
