import { emit } from "./events";
import { config } from "./config";
import { bump, toast } from "./meta";
import { attackBonus, callCooldown, foodPerSecond } from "./rules";
import { ANT_TYPES, type AntType, type Enemy, type EnemyKind, type GameState, type Raid } from "./types";

type Spec = { name: string; health: number; attack: number; flying: boolean; level: number; armor: number; swarm?: number };
const R = config.raids as Record<EnemyKind, Spec>;
const KINDS: EnemyKind[] = ["spider", "termite", "beetle", "scorpion", "wasp"];
type Fighter = { health: number; attack: number; fighter?: boolean; splash?: boolean; splashTargets?: number; flyer?: boolean };
const A = config.ants as Record<AntType, Fighter>;
/** The fighters, strongest effects first so the numbers read the same everywhere. */
export const FIGHTERS = ANT_TYPES.filter((t) => A[t].fighter);

/**
 * The raiders for the next raid. Its size grows with the raids already won (a lost raid comes back the same size), and its
 * kinds with the colony level: the newest kind the colony has met leads the raid, older kinds fill it up. Termites come in
 * swarms. From colony level 6, every 5th raid brings the Centipede.
 */
/**
 * The next raid's twist: none for the first raids, then a cycle of raider types it leans to and "rear" raids (a hidden group from the back tunnel).
 * Picked by raids won, so a lost raid comes back exactly the same; a lean to a kind the colony hasn't met yet is no twist.
 */
export function twistOf(state: GameState): string {
  const T = config.economy.raidTwists, won = state.stats.raidsWon;
  if (won < T.fromWins) return "";
  const twist = T.cycle[(won - T.fromWins) % T.cycle.length] ?? "";
  return twist === "rear" || twist === "" || R[twist as EnemyKind].level <= state.colonyLevel ? twist : "";
}

export function nextRaiders(state: GameState): Enemy[] {
  const won = state.stats.raidsWon, twist = twistOf(state);
  const open = KINDS.filter((k) => R[k].level <= state.colonyLevel);
  const lead = open[open.length - 1] ?? "spider";
  const count = won === 0 ? 2 : won === 1 ? 3 : Math.round(3 + won * config.economy.raidGrowth.perWin);
  const leanEvery = Math.round(1 / config.economy.raidTwists.lean);
  const list: Enemy[] = [];
  for (let i = 0; i < count; i++) {
    const kind = twist && twist !== "rear" && i % leanEvery === 0 ? (twist as EnemyKind) : i % 2 === 0 ? lead : open[(i >> 1) % open.length] ?? "spider";
    for (let k = 0; k < (R[kind].swarm ?? 1); k++) list.push(enemy(kind, state));
  }
  if (state.colonyLevel >= 6 && (won + 1) % 5 === 0) list.push(enemy("boss", state));
  return list;
}

/** A rear raid's hidden group: a share of the raid, of the colony's toughest raider kinds, that the forecast never sees. */
function rearGroup(state: GameState, front: number): Enemy[] {
  const open = KINDS.filter((k) => R[k].level <= state.colonyLevel), n = Math.max(1, Math.round(front * config.economy.raidTwists.rear.share));
  return Array.from({ length: n }, (_, i) => enemy(open[open.length - 1 - (i % Math.min(2, open.length))] ?? "spider", state));
}

/**
 * A raider, tougher at each colony level (a bigger colony draws bigger hunters) and with every raid won (they keep coming back stronger after the
 * last colony level), so soldiers alone stop being enough.
 */
function enemy(kind: EnemyKind, state: GameState): Enemy {
  const s = R[kind], g = config.economy.raidGrowth, up = Math.max(0, state.colonyLevel - 1), tough = 1 + g.perWinToughness * state.stats.raidsWon;
  const hp = Math.round(s.health * (1 + g.health * up) * tough);
  return { kind, name: s.name, hp, maxHp: hp, attack: s.attack * (1 + g.attack * up) * tough, flying: s.flying, armor: s.armor, boss: kind === "boss" };
}

export function guardHealth(state: GameState): number {
  return FIGHTERS.reduce((sum, t) => sum + state.ants[t] * A[t].health, 0);
}
export function fighterCount(state: GameState): number {
  return FIGHTERS.reduce((sum, t) => sum + state.ants[t], 0);
}

export function beginRaid(state: GameState): void {
  const hp = guardHealth(state);
  const twist = twistOf(state), enemies = nextRaiders(state);
  const raid: Raid = {
    enemies, twist, ...(twist === "rear" ? { rear: rearGroup(state, enemies.length), rearAt: config.economy.raidSeconds * config.economy.raidTwists.rear.at } : {}), guardHp: hp, guardMax: hp, traps: config.economy.trapStock,
    callLeft: 0, callCool: 0, elapsed: 0, outcome: "", jelly: 0, food: 0, stolen: 0, tip: "",
  };
  state.raid = raid;
  state.warning = 0;
  state.raidNumber += 1;
}

/** One step of a fight: every fighter type strikes, the raiders strike back at the defenders' shared stamina. */
function fight(state: GameState, raid: Raid, dt: number): void {
  const bonus = attackBonus(state) * (raid.callLeft > 0 ? config.economy.callBoost : 1);
  for (const type of FIGHTERS) {
    const n = state.ants[type], spec = A[type];
    if (n <= 0) continue;
    // How much of a hit lands: armor softens every hit but a bullet ant's, and ground fighters only half hit flyers.
    const lands = (e: Enemy) => (type === "bullet" ? 1 : 1 - e.armor) * (e.flying && !spec.flyer ? 0.5 : 1);
    let dmg = n * spec.attack * bonus * dt;
    // Fire ants burn the first few raiders at once (up to splashTargets), not the whole raid: uncapped, one fire ant out-hit ten soldiers.
    if (spec.splash) { let left = spec.splashTargets ?? Infinity; for (const e of raid.enemies) if (e.hp > 0 && left-- > 0) e.hp -= dmg * lands(e); continue; }
    // One target at a time; what is left after a kill carries over to the next raider.
    for (const e of raid.enemies) {
      if (e.hp <= 0) continue;
      const k = lands(e), kill = e.hp / k;
      if (dmg < kill) { e.hp -= dmg * k; break; }
      e.hp = 0; dmg -= kill;
    }
  }
  for (const e of raid.enemies) if (e.hp < 0) e.hp = 0;
  const armor = Math.max(0.2, 1 - (state.queen.armor ?? 0) * config.economy.armorCut);
  const hit = raid.enemies.reduce((sum, e) => sum + (e.hp > 0 ? e.attack : 0), 0);
  raid.guardHp -= hit * dt * armor;
}

export function stepRaid(state: GameState, dt: number): void {
  const raid = state.raid;
  if (!raid || raid.outcome) return;
  raid.elapsed += dt;
  if (raid.callLeft > 0) raid.callLeft -= dt;
  if (raid.callCool > 0) raid.callCool -= dt;
  // The back-tunnel group joins the fight on time; if the front falls first, it is already on its way and comes at once.
  if (raid.rear && (raid.elapsed >= (raid.rearAt ?? 0) || raid.enemies.every((e) => e.hp <= 0))) {
    raid.enemies.push(...raid.rear); delete raid.rear;
    state.rearSeen = state.stats.raidsWon;
    toast(state, config.texts.rearArrive);
  }
  fight(state, raid, dt);
  if (!raid.rear && raid.enemies.every((e) => e.hp <= 0)) finishRaid(state, true);
  else if (raid.guardHp <= 0 || raid.elapsed > config.economy.raidSeconds) finishRaid(state, false);
}

/**
 * How the next raid would go with the colony as it is now, without the queen's call or traps: whether it is won, and how many
 * more soldiers would make it a win. Shown in the warning. It counts the raiders the scouts can see: a rear raid's back-tunnel group
 * is left out on purpose (the warning says it is coming) until the colony has met it, so following the forecast to the letter is not always enough.
 */
export function forecast(state: GameState): { win: boolean; soldiersMore: number } {
  const trial = (extra: number): boolean => {
    const ants = { ...state.ants, soldier: state.ants.soldier + extra };
    const s = { ...state, ants } as GameState;
    const hp = guardHealth(s);
    // A back-tunnel group the colony has already met (a lost rear raid coming back) is counted; an unseen one is not.
    const known = twistOf(state) === "rear" && state.rearSeen === state.stats.raidsWon;
    const enemies = nextRaiders(state);
    if (known) enemies.push(...rearGroup(state, enemies.length));
    const raid: Raid = { enemies, guardHp: hp, guardMax: hp, traps: 0, callLeft: 0, callCool: 0, elapsed: 0, outcome: "", jelly: 0, food: 0, stolen: 0, tip: "" };
    for (let t = 0; t < config.economy.raidSeconds; t += 0.25) {
      fight(s, raid, 0.25);
      if (raid.enemies.every((e) => e.hp <= 0)) return true;
      if (raid.guardHp <= 0) return false;
    }
    return false;
  };
  if (trial(0)) return { win: true, soldiersMore: 0 };
  for (let n = 1; n <= 40; n++) if (trial(n)) return { win: false, soldiersMore: n };
  return { win: false, soldiersMore: 40 };
}

export function useCall(state: GameState): string {
  const raid = state.raid;
  if (!raid || raid.outcome) return "";
  if (raid.callCool > 0) return "The queen's call is cooling down";
  raid.callLeft = config.economy.callSeconds;
  raid.callCool = callCooldown(state);
  bump(state, "call", 1);
  emit({ k: "call" });
  return "";
}

export function placeTrap(state: GameState): string {
  const raid = state.raid;
  if (!raid || raid.outcome) return "";
  if (raid.traps <= 0) return "No traps left";
  if (state.food < config.economy.trapCost) return config.texts.poor;
  const target = raid.enemies.find((e) => e.hp > 0 && !e.flying);
  if (!target) return "Traps can't catch flyers";
  state.food -= config.economy.trapCost;
  raid.traps -= 1;
  target.hp = Math.max(0, target.hp - config.economy.trapDamage);
  emit({ k: "trap" });
  return "";
}

/** The tip on a lost raid: the single change that would have helped most. */
function tipFor(state: GameState, raid: Raid): string {
  const T = config.texts.tips;
  const f = forecast(state);
  if (fighterCount(state) === 0) return T.noSoldiers;
  if (raid.twist === "rear") return T.rear;
  if (raid.enemies.some((e) => e.hp > 0 && e.flying) && state.ants.scout === 0) return T.flyers;
  if (raid.enemies.filter((e) => e.kind === "termite").length > 3 && state.ants.fire === 0 && state.colonyLevel >= 4) return T.swarm;
  if (f.soldiersMore > 0) return T.more.replace("{n}", String(f.soldiersMore));
  return T.call;
}

function finishRaid(state: GameState, win: boolean): void {
  const raid = state.raid;
  if (!raid || raid.outcome) return;
  const now = state.activeMs / 1000;
  if (win) {
    raid.outcome = "win";
    raid.food = Math.round(20 + state.stats.raidsWon * 15 + foodPerSecond(state) * config.economy.raidWinSeconds);
    raid.jelly = raid.enemies.some((e) => e.boss) ? 25 : Math.min(10, 3 + state.stats.raidsWon);
    state.food += raid.food;
    state.jelly += raid.jelly;
    state.stats.raidsWon += 1;
    if (raid.enemies.some((e) => e.boss)) state.stats.bosses += 1;
    bump(state, "raid", 1);
    toast(state, config.texts.win);
    emit({ k: "won" });
    state.nextRaidAt = now + config.economy.raidEverySeconds;
  } else {
    raid.outcome = "lose";
    // A loss hurts: food (at least a minute and a half of income), a third of the fighters, and the fungus farms trampled for a while.
    const L = config.economy.raidLoss;
    raid.stolen = Math.min(state.food, Math.max(state.food * config.economy.lossFood, foodPerSecond(state) * L.seconds));
    state.food -= raid.stolen;
    raid.fallen = 0;
    for (const t of FIGHTERS) { const n = Math.floor(state.ants[t] * L.fighters); state.ants[t] -= n; raid.fallen += n; }
    const farms = state.rooms.filter((r) => r.type === "farm").slice(0, L.farms);
    for (const room of farms.length ? farms : state.rooms.slice(0, 1)) room.damagedUntil = state.activeMs + config.economy.damageSeconds * 1000;
    raid.trampled = farms.length;
    raid.tip = tipFor(state, raid);
    toast(state, config.texts.lose);
    emit({ k: "lost" });
    // The same raid comes back sooner, the same size, so a loss is a lesson rather than a spiral.
    state.nextRaidAt = now + config.economy.retrySeconds;
  }
  state.panel = "raid";
}

export function closeRaid(state: GameState): void {
  if (!state.raid || !state.raid.outcome) return;
  state.raid = null;
  if (state.panel === "raid") state.panel = "";
}
