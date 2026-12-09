import { finishDig } from "./actions";
import { bump, refreshLevel, toast } from "./meta";
import { beginRaid, stepRaid } from "./raid";
import { digPower, foodPerSecond, storageCap } from "./rules";
import { ANTS, config } from "./config";
import { ANT_TYPES, type GameState } from "./types";
import { emit } from "./events";

export function step(state: GameState, dt: number): void {
  state.nowMs += dt * 1000;
  state.activeMs += dt * 1000;
  dig(state, dt);
  grow(state, dt);
  feed(state, dt);
  scout(state, dt);
  watchRaid(state, dt);
  refreshLevel(state);
  announce(state);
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
    state.ants[job.type] += 1;
  }
}

/** Winged scouts bring home a jelly drop now and then. */
function scout(state: GameState, dt: number): void {
  if (state.ants.scout <= 0) return;
  state.scoutClock += dt;
  const every = ANTS.scout.jellyEvery ?? 60;
  if (state.scoutClock >= every) {
    state.scoutClock -= every;
    state.jelly += state.ants.scout;
    emit({ k: "jelly", n: state.ants.scout });
  }
}

/** A new colony level that opens a new ant type says so, once. */
function announce(state: GameState): void {
  if (state.announced >= state.colonyLevel) return;
  for (const type of ANT_TYPES) {
    const level = ANTS[type].level;
    if (level > state.announced && level <= state.colonyLevel) {
      emit({ k: "unlock", type });
      toast(state, config.texts.newAnt.replace("{name}", ANTS[type].name));
    }
  }
  state.announced = state.colonyLevel;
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
