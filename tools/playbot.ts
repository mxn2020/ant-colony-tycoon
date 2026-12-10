/**
 * A headless player for the real sim: digs, builds what is short, hatches workers and the best ants open, raises fighters when the
 * raid forecast says it would lose, buys queen upgrades with jelly, and uses the queen's call and the pebble trap in every raid.
 * It plays like a sensible, attentive player (one decision a second) and reports the raids and how the colony grows.
 * Usage: npx tsx tools/playbot.ts [minutes=60] [--lazy] [--careful] [--passive] [--raids] [--why]
 *   --lazy: never raises fighters from the forecast (a careless player); --careful: over-prepares for rear raids; --passive: never taps the queen's call or the trap;
 *   --raids / --why: log each raid's forces / the food rate's inputs.
 */
import { useStore, loadGame } from "../src/sim/save";
import { step } from "../src/sim/tick";
import { toggleDig, tryHatch, hatchBlock, tryBuild, openBuild, rally, trap, dismissRaid } from "../src/sim/actions";
import { tryQueen } from "../src/sim/buys";
import { forecast, FIGHTERS, twistOf } from "../src/sim/raid";
import { layerOpen, roomCost, popCap, storageCap, foodPerSecond, soldierCap } from "../src/sim/rules";
import { neighbors, roomAt, population, freeSideCell } from "../src/sim/query";
import { config } from "../src/sim/config";
import { ANT_TYPES, type GameState, type RoomType } from "../src/sim/types";

const minutes = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 60), lazy = process.argv.includes("--lazy"), careful = process.argv.includes("--careful"), passive = process.argv.includes("--passive");
useStore({ get: () => null, set: () => {}, remove: () => {} });
const s: GameState = loadGame(Date.UTC(2026, 11, 9));
const log: string[] = [];
let raids = 0, lost = 0, lastLevel = s.colonyLevel, stolen = 0;
const at = () => `${String(Math.floor(s.activeMs / 60000)).padStart(3)}:${String(Math.floor((s.activeMs / 1000) % 60)).padStart(2, "0")}`;

function digSomething(): void {
  if (s.cells.some((c) => c.queued)) return;
  const options = s.cells.filter((c) => !c.dug && c.row > 0 && c.row < config.soil.crystalRow && layerOpen(s, c.row) && neighbors(s, c.col, c.row).some((n) => n.dug));
  options.sort((a, b) => a.row - b.row || Math.abs(a.col - config.economy.tunnelCol) - Math.abs(b.col - config.economy.tunnelCol));
  if (options[0]) toggleDig(s, options[0]);
}
function build(type: RoomType): boolean {
  // Upgrade an existing room of that type first, else a free side tunnel.
  const room = s.rooms.find((r) => r.type === type && r.level < config.rooms[type].maxLevel && s.food >= roomCost(s, type, r));
  if (room) { openBuild(s, room.col, room.row); return tryBuild(s, type) === ""; }
  const free = freeSideCell(s);
  if (!free || s.food < roomCost(s, type, null)) return false;
  openBuild(s, free.col, free.row);
  return tryBuild(s, type) === "" && !!roomAt(s, free.col, free.row);
}
function decide(): void {
  if (s.raid) {
    if (s.raid.elapsed < 1.01 && process.argv.includes("--raids")) console.log(`${at()} raid ${raids + 1} [${s.raid.twist || "-"}${s.raid.rear ? "+" + s.raid.rear.length : ""}]: ${s.raid.enemies.length} raiders hp ${Math.round(s.raid.enemies.reduce((a, e) => a + e.hp, 0))} vs guard hp ${Math.round(s.raid.guardHp)}, fighters ${FIGHTERS.reduce((n, t) => n + s.ants[t], 0)}/${soldierCap(s)}, food ${Math.round(s.food)}`);
    if (!passive) { rally(s); trap(s); }
    if (s.raid.outcome && process.argv.includes("--raids")) console.log(`${at()}   -> ${s.raid.outcome} in ${s.raid.elapsed.toFixed(0)}s, guard left ${Math.round(s.raid.guardHp)}/${Math.round(s.raid.guardMax)}`);
    if (s.raid.outcome) { raids++; if (s.raid.outcome === "lose") { lost++; stolen += s.raid.stolen; log.push(`${at()} raid ${raids} LOST (${Math.round(s.raid.stolen)} food stolen)`); } dismissRaid(s); }
    return;
  }
  digSomething();
  for (const id of Object.keys(config.queen)) tryQueen(s, id as never);
  const f = forecast(s);
  // --careful: on a rear-raid warning, raise fighters up to the cap (the forecast can't count the back-tunnel group).
  const spare = careful && s.warning > 0 && twistOf(s) === "rear" && FIGHTERS.reduce((n, t) => n + s.ants[t], 0) < soldierCap(s);
  if (!lazy && (!f.win || spare)) {
    const fighter = [...FIGHTERS].reverse().find((t) => !hatchBlock(s, t));
    if (fighter) { tryHatch(s, fighter); return; }
    if (fighterCountCap()) build("barracks");
    return;
  }
  if (s.food > storageCap(s) * 0.8) build("store");
  if (population(s) >= popCap(s)) build("dorm");
  if (!build("nursery") && !build("farm")) {
    const gatherer = [...ANT_TYPES].reverse().find((t) => !config.ants[t].fighter && t !== "nurse" && t !== "digger" && !hatchBlock(s, t)) ?? "worker";
    if (!hatchBlock(s, gatherer)) tryHatch(s, gatherer);
  }
  if (s.cells.filter((c) => c.queued).length === 0 && !hatchBlock(s, "digger") && (s.hatched.digger ?? 0) < 3) tryHatch(s, "digger");
}
const fighterCountCap = () => soldierCap(s) <= FIGHTERS.reduce((n, t) => n + (s.ants?.[t] ?? 0), 0);

for (let t = 0; t < minutes * 60; t++) {
  step(s, 1);
  decide();
  if (process.argv.includes("--why") && t % 60 === 59 && t < 600) { const fr = s.rooms.filter((r) => r.type === "farm"); console.log(`${at()} food/s ${foodPerSecond(s).toFixed(1)} workers ${s.ants.worker} trails ${s.trails} leaf ${s.ants.leafcutter} farms ${fr.length} lv ${fr.reduce((a, r) => a + r.level, 0)} appetite ${s.queen.appetite ?? 0} colony ${s.colonyLevel} treasures ${s.treasures.length} vault ${s.rooms.some((r) => r.type === "vault")} food ${Math.round(s.food)}`); }
  if (s.colonyLevel !== lastLevel) { log.push(`${at()} colony level ${s.colonyLevel}  food/s ${foodPerSecond(s).toFixed(1)}`); lastLevel = s.colonyLevel; }
}
console.log(log.join("\n"));
console.log(`barracks ${s.rooms.filter((r) => r.type === "barracks").map((r) => r.level).join(",")}  fighters ${FIGHTERS.map((t) => t + " " + s.ants[t]).join(", ")}`);
console.log(`${minutes} min ${lazy ? "(lazy)" : ""}: level ${s.colonyLevel}, raids ${raids}, lost ${lost}, food stolen ${Math.round(stolen)}, food/s ${foodPerSecond(s).toFixed(1)}, ants ${population(s)}`);
