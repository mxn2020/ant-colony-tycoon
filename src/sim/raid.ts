import { emit } from "./events";
import { config } from "./config";
import { bump, toast } from "./meta";
import { attackBonus, callCooldown } from "./rules";
import type { Enemy, GameState, Raid } from "./types";

export function enemyCount(state: GameState): number {
  return Math.max(1, Math.round(3 + 1.5 * (state.raidNumber + 1)));
}

export function wantedSoldiers(state: GameState): number {
  return Math.max(1, Math.ceil(enemyCount(state) * 0.8));
}

function enemyKind(state: GameState): { name: string; health: number; attack: number; flying: boolean; armor: number } {
  if (state.colonyLevel >= 5) {
    return { name: config.raids.wasp.name, health: config.raids.wasp.health, attack: config.raids.wasp.attack, flying: true, armor: 0 };
  }
  if (state.colonyLevel >= 3) {
    return { name: config.raids.beetle.name, health: config.raids.beetle.health, attack: config.raids.beetle.attack, flying: false, armor: config.raids.beetle.armor };
  }
  return { name: config.raids.spider.name, health: config.raids.spider.health, attack: config.raids.spider.attack, flying: false, armor: 0 };
}

export function beginRaid(state: GameState): void {
  const kind = enemyKind(state);
  const count = enemyCount(state);
  const enemies: Enemy[] = [];
  for (let i = 0; i < count; i += 1) {
    const health = kind.health * (1 + kind.armor);
    enemies.push({
      name: kind.name,
      hp: health,
      maxHp: health,
      attack: kind.attack,
      flying: kind.flying,
      boss: false,
    });
  }
  const bossRaid = state.colonyLevel >= 6 && (state.raidNumber + 1) % 5 === 0;
  if (bossRaid) {
    const boss = config.raids.boss;
    enemies.push({
      name: boss.name,
      hp: boss.health,
      maxHp: boss.health,
      attack: boss.attack,
      flying: false,
      boss: true,
    });
  }
  const soldiers = state.soldiers;
  const raid: Raid = {
    enemies,
    soldierHp: soldiers * config.ants.soldier.health,
    soldierMax: soldiers * config.ants.soldier.health,
    traps: config.economy.trapStock,
    callLeft: 0,
    callCool: 0,
    elapsed: 0,
    outcome: "",
    jelly: 0,
    food: 0,
  };
  state.raid = raid;
  state.warning = 0;
  state.raidNumber += 1;
}

export function stepRaid(state: GameState, dt: number): void {
  const raid = state.raid;
  if (!raid || raid.outcome) {
    return;
  }
  raid.elapsed += dt;
  if (raid.callLeft > 0) {
    raid.callLeft -= dt;
  }
  if (raid.callCool > 0) {
    raid.callCool -= dt;
  }
  const living = raid.enemies.filter((enemy) => enemy.hp > 0);
  const call = raid.callLeft > 0 ? 2 : 1;
  let dps = state.soldiers * config.ants.soldier.attack * attackBonus(state) * call;
  if (state.soldiers <= 0) {
    dps = 0;
    raid.soldierHp = 0;
  }
  let left = dps * dt;
  for (const enemy of living) {
    const hit = Math.min(enemy.hp, left);
    enemy.hp -= hit;
    left -= hit;
    if (left <= 0) {
      break;
    }
  }
  let enemyDps = 0;
  for (const enemy of raid.enemies) {
    if (enemy.hp > 0) {
      enemyDps += enemy.attack;
    }
  }
  const armor = Math.max(0.2, 1 - (state.queen.armor ?? 0) * config.economy.armorCut);
  raid.soldierHp -= enemyDps * dt * armor;
  if (raid.enemies.every((enemy) => enemy.hp <= 0)) {
    finishRaid(state, true);
    return;
  }
  if (raid.soldierHp <= 0 || raid.elapsed > 40) {
    finishRaid(state, raid.enemies.every((enemy) => enemy.hp <= 0));
  }
}

export function useCall(state: GameState): string {
  const raid = state.raid;
  if (!raid || raid.outcome) {
    return "";
  }
  if (raid.callCool > 0) {
    return "Call is cooling down";
  }
  raid.callLeft = config.economy.callSeconds;
  raid.callCool = callCooldown(state);
  bump(state, "call", 1);
  return "";
}

export function placeTrap(state: GameState): string {
  const raid = state.raid;
  if (!raid || raid.outcome) {
    return "";
  }
  if (raid.traps <= 0) {
    return "No traps left";
  }
  if (state.food < config.economy.trapCost) {
    return config.texts.poor;
  }
  state.food -= config.economy.trapCost;
  raid.traps -= 1;
  const target = raid.enemies.find((enemy) => enemy.hp > 0 && !enemy.flying);
  if (target) {
    target.hp -= config.economy.trapDamage;
  }
  return "";
}

function finishRaid(state: GameState, win: boolean): void {
  const raid = state.raid;
  if (!raid || raid.outcome) {
    return;
  }
  if (win) {
    raid.outcome = "win";
    raid.food = 20 + state.raidNumber * 10;
    raid.jelly = raid.enemies.some((enemy) => enemy.boss) ? 25 : Math.min(10, 3 + state.raidNumber);
    state.food += raid.food;
    state.jelly += raid.jelly;
    state.stats.raidsWon += 1;
    if (raid.enemies.some((enemy) => enemy.boss)) {
      state.stats.bosses += 1;
    }
    bump(state, "raid", 1);
    toast(state, config.texts.win);
    emit({ k: "won" });
  } else {
    raid.outcome = "lose";
    state.food *= 1 - config.economy.lossFood;
    const room = state.rooms[0];
    if (room) {
      room.damagedUntil = state.activeMs + config.economy.damageSeconds * 1000;
    }
    toast(state, config.texts.lose);
    emit({ k: "lost" });
  }
  state.panel = "raid";
  state.nextRaidAt = state.activeMs / 1000 + config.economy.raidEverySeconds;
}

export function closeRaid(state: GameState): void {
  if (!state.raid || !state.raid.outcome) {
    return;
  }
  state.raid = null;
  if (state.panel === "raid") {
    state.panel = "";
  }
}
