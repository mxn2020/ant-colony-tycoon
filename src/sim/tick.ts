import { finishDig } from "./actions";
import { bump, refreshLevel } from "./meta";
import { beginRaid, stepRaid } from "./raid";
import { digPower, foodPerSecond, storageCap } from "./rules";
import { config } from "./config";
import type { GameState } from "./types";
import { emit } from "./events";

export function step(state: GameState, dt: number): void {
  state.nowMs += dt * 1000;
  state.activeMs += dt * 1000;
  dig(state, dt);
  grow(state, dt);
  feed(state, dt);
  watchRaid(state, dt);
  refreshLevel(state);
}

function dig(state: GameState, dt: number): void {
  let budget = digPower(state) * dt;
  for (const cell of state.cells) {
    if (!cell.queued || cell.dug) {
      continue;
    }
    const need = cell.hardness - cell.progress;
    const take = Math.min(need, budget);
    cell.progress += take;
    budget -= take;
    if (cell.progress >= cell.hardness - 0.0001) {
      finishDig(state, cell);
    }
    if (budget <= 0) {
      break;
    }
  }
}

function grow(state: GameState, dt: number): void {
  for (const job of state.jobs) {
    job.left -= dt;
  }
  const done = state.jobs.filter((job) => job.left <= 0);
  state.jobs = state.jobs.filter((job) => job.left > 0);
  for (const job of done) {
    emit({ k: "hatched", type: job.type });
    if (job.type === "worker") {
      state.workers += 1;
    } else if (job.type === "digger") {
      state.diggers += 1;
    } else {
      state.soldiers += 1;
    }
  }
}

function feed(state: GameState, dt: number): void {
  const gain = foodPerSecond(state) * dt;
  state.food += gain;
  if (gain > 0) {
    bump(state, "earn", gain);
  }
  const cap = storageCap(state);
  if (state.food > cap) {
    state.food = cap;
    state.waste = true;
  } else {
    state.waste = false;
  }
}

function watchRaid(state: GameState, dt: number): void {
  if (state.raid) {
    stepRaid(state, dt);
    return;
  }
  const now = state.activeMs / 1000;
  const left = state.nextRaidAt - now;
  if (left <= config.economy.warningSeconds && left > 0) {
    state.warning = left;
    if (!state.briefed) {
      state.briefed = true;
      state.toast = config.texts.raidSoon;
      state.toastUntil = state.nowMs + 2400;
    }
  } else {
    state.warning = 0;
  }
  if (left <= 0) {
    emit({ k: "raid" });
    beginRaid(state);
  }
}
