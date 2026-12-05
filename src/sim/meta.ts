import { config } from "./config";
import { dayGap, dayKey } from "./format";
import { hashSeed, mulberry32 } from "./rng";
import { foodPerSecond } from "./rules";
import type { GameState } from "./types";

export function toast(state: GameState, text: string): void {
  state.toast = text;
  state.toastUntil = state.nowMs + 2400;
}

export function bump(state: GameState, id: string, amount: number): void {
  for (const quest of state.quests) {
    if (quest.id === id && !quest.claimed) {
      quest.have = Math.min(quest.need, quest.have + amount);
    }
  }
}

export function refreshLevel(state: GameState): void {
  const next = computeLevel(state);
  if (next > state.colonyLevel) {
    state.colonyLevel = next;
    toast(state, `Colony level ${next}`);
    bump(state, "level", 1);
  }
}

function computeLevel(state: GameState): number {
  let level = 1;
  const ants = state.workers + state.diggers + state.soldiers;
  if (state.stats.dug >= 8) {
    level = 2;
  }
  if (state.stats.dug >= 16 && ants >= 8) {
    level = 3;
  }
  if (state.stats.raidsWon >= 1 && state.stats.chambers >= 3) {
    level = 4;
  }
  if (state.stats.dug >= 40 && state.stats.raidsWon >= 2) {
    level = 5;
  }
  if (state.stats.raidsWon >= 4 && state.treasures.length >= 4) {
    level = 6;
  }
  if (state.stats.bosses >= 1) {
    level = 7;
  }
  if (state.treasures.length >= 12 && state.stats.bosses >= 1) {
    level = 8;
  }
  return level;
}

export function ensureQuests(state: GameState, now: number): void {
  const today = dayKey(now);
  if (state.questDay === today && state.quests.length === 3) {
    return;
  }
  const rand = mulberry32(hashSeed(`${config.economy.seed}:${today}`));
  const pool = [...config.quests.pool];
  const picked = [];
  while (picked.length < 3 && pool.length > 0) {
    const index = Math.floor(rand() * pool.length);
    const quest = pool.splice(index, 1)[0];
    if (!quest) {
      break;
    }
    let need = quest.need;
    if (quest.id === "earn") {
      need = Math.max(50, Math.floor(foodPerSecond(state) * 600));
    }
    picked.push({ id: quest.id, need, have: 0, text: quest.text, claimed: false });
  }
  state.quests = picked;
  state.questDay = today;
}

export function claimQuest(state: GameState, id: string): string {
  const quest = state.quests.find((item) => item.id === id);
  if (!quest || quest.claimed || quest.have < quest.need) {
    return "";
  }
  quest.claimed = true;
  const rate = Math.max(0.2, foodPerSecond(state));
  state.food += rate * 300;
  state.jelly += 3 + (quest.id.length % 6);
  toast(state, "Quest complete");
  return "";
}

export function rollStreak(state: GameState, now: number): void {
  const today = dayKey(now);
  if (state.streakClaimed === today) {
    return;
  }
  if (!state.lastStreak) {
    state.streak = 1;
  } else {
    const gap = dayGap(state.lastStreak, today);
    if (gap <= 0) {
      return;
    }
    if (gap <= 2) {
      state.streak = state.streak >= 7 ? 1 : state.streak + 1;
    } else {
      state.streak = 1;
    }
  }
  state.lastStreak = today;
  state.streakClaimed = today;
  const prize = config.economy.streak[state.streak - 1];
  if (!prize) {
    return;
  }
  const rate = Math.max(0.2, foodPerSecond(state));
  state.food += rate * prize.foodMin * 60;
  state.jelly += prize.jelly;
  if (prize.soldier) {
    state.soldiers += 1;
    state.hatched.soldier += 1;
  }
}

export function noteTreasure(state: GameState, name: string): void {
  if (state.treasures.includes(name)) {
    return;
  }
  state.treasures.push(name);
  const count = state.treasures.length;
  const index = config.treasures.jellyAt.indexOf(count);
  if (index >= 0) {
    state.jelly += config.treasures.jellyGrant[index] ?? 0;
  }
  toast(state, name);
  bump(state, "treasure", 1);
}

export function applyOffline(state: GameState, now: number): void {
  const delta = now - state.savedAt;
  if (delta < 0) {
    state.savedAt = now;
    return;
  }
  const seconds = delta / 1000;
  if (seconds >= config.economy.welcomeMinSeconds) {
    const capped = Math.min(seconds, offlineSeconds(state));
    state.offlineFood = foodPerSecond(state) * capped * offlineRate(state);
    state.showWelcome = state.offlineFood > 0;
    if (state.showWelcome) {
      state.panel = "welcome";
    }
  }
  state.savedAt = now;
}

function offlineSeconds(state: GameState): number {
  const step = config.rest.steps[state.queen.rest ?? 0] ?? config.rest.steps[0];
  return step ? step.cap : 7200;
}

function offlineRate(state: GameState): number {
  const step = config.rest.steps[state.queen.rest ?? 0] ?? config.rest.steps[0];
  return step ? step.eff : 0.5;
}

export function collectOffline(state: GameState): void {
  if (!state.showWelcome) {
    return;
  }
  state.food += state.offlineFood;
  state.offlineFood = 0;
  state.showWelcome = false;
  if (state.panel === "welcome") {
    state.panel = "";
  }
  bump(state, "earn", 1);
}
