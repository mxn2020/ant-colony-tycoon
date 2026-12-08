import { config } from "../sim/config";
import { fmt } from "../sim/format";
import { population } from "../sim/query";
import { foodPerSecond, hatchCost, popCap, storageCap } from "../sim/rules";
import { wantedSoldiers } from "../sim/raid";
import { nextGoal } from "../sim/meta";
import type { GameState } from "../sim/types";

export function mountHud(): void {
  const top = document.querySelector("#top");
  const bar = document.querySelector("#bar");
  if (!top || !bar) {
    return;
  }
  const chip = (id: string, cls: string): string => `<span id="${id}" class="chip ${cls}"><i></i><b></b></span>`;
  top.innerHTML = [chip("food", "c-food"), chip("rate", "c-rate"), chip("jelly", "c-jelly"), chip("pop", "c-pop"), chip("level", "c-level")].join("");
  bar.innerHTML = [
    hatchButton("worker", "Worker"),
    hatchButton("digger", "Digger"),
    hatchButton("soldier", "Soldier"),
    `<button type="button" data-panel="build">Build</button>`,
    `<button type="button" data-panel="queen">Queen</button>`,
    `<button type="button" data-panel="book">Book</button>`,
    `<button type="button" data-panel="quests">Quests</button>`,
    `<button type="button" data-panel="settings">Settings</button>`,
    `<button type="button" data-mute>Mute</button>`,
  ].join("");
}

function hatchButton(type: string, label: string): string {
  return `<button type="button" class="hatch" data-hatch="${type}"><span>${label}</span><b id="cost-${type}"></b></button>`;
}

export function paintHud(state: GameState): void {
  const cap = storageCap(state);
  setText("#food b", `${fmt(state.food)}/${fmt(cap)}`);
  setText("#rate b", `${foodPerSecond(state).toFixed(1)}/s`);
  setText("#jelly b", fmt(state.jelly));
  setText("#pop b", `${population(state)}/${popCap(state)}`);
  setText("#level b", `Lv ${state.colonyLevel}`);
  const full = population(state) >= popCap(state);
  for (const type of ["worker", "digger", "soldier"] as const) {
    const cost = hatchCost(state, type);
    setText(`#cost-${type}`, fmt(cost));
    document.querySelector(`[data-hatch="${type}"]`)?.classList.toggle("dim", state.food < cost || full);
  }
  // Store-full warning only when food is really being wasted, and not in the first minute (the start is full by design).
  document.querySelector("#food")?.classList.toggle("flash", state.waste && state.activeMs > 60000);
  setText("#goal", nextGoal(state));
  const hint = document.querySelector("#hint");
  if (hint) {
    hint.textContent = hintText(state);
  }
  const toast = document.querySelector("#toast");
  if (toast instanceof HTMLElement) {
    const show = state.toast !== "" && state.nowMs < state.toastUntil;
    toast.hidden = !show;
    toast.textContent = show ? state.toast : "";
  }
}

function hintText(state: GameState): string {
  if (state.warning > 0) {
    return `${config.texts.raidSoon}. ${config.texts.wanted}: ${wantedSoldiers(state)}`;
  }
  if (state.tutorial === 0) {
    return config.texts.hintDig;
  }
  if (state.tutorial === 1) {
    return config.texts.hintHatch;
  }
  if (state.tutorial === 2) {
    return config.texts.hintStore;
  }
  return "";
}

function setText(sel: string, text: string): void {
  const node = document.querySelector(sel);
  if (node) {
    node.textContent = text;
  }
}
