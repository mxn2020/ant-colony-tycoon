import { config } from "../sim/config";
import { fmt } from "../sim/format";
import { population } from "../sim/query";
import { foodPerSecond, hatchCost, popCap, storageCap } from "../sim/rules";
import { wantedSoldiers } from "../sim/raid";
import type { GameState } from "../sim/types";

export function mountHud(): void {
  const top = document.querySelector("#top");
  const bar = document.querySelector("#bar");
  if (!top || !bar) {
    return;
  }
  top.innerHTML = [
    `<span id="food"></span>`,
    `<span id="rate"></span>`,
    `<span id="jelly"></span>`,
    `<span id="pop"></span>`,
    `<span id="level"></span>`,
  ].join("");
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
  return `<button type="button" data-hatch="${type}">${label} <b id="cost-${type}"></b></button>`;
}

export function paintHud(state: GameState): void {
  setText("#food", `Food ${fmt(state.food)}/${fmt(storageCap(state))}`);
  setText("#rate", `${foodPerSecond(state).toFixed(1)} /s`);
  setText("#jelly", `Jelly ${fmt(state.jelly)}`);
  setText("#pop", `Ants ${population(state)}/${popCap(state)}`);
  setText("#level", `Level ${state.colonyLevel}`);
  setText("#cost-worker", fmt(hatchCost(state, "worker")));
  setText("#cost-digger", fmt(hatchCost(state, "digger")));
  setText("#cost-soldier", fmt(hatchCost(state, "soldier")));
  const food = document.querySelector("#food");
  if (food) {
    food.classList.toggle("flash", state.waste);
  }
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
