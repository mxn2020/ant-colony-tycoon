import { ANTS, config } from "../sim/config";
import { fmt } from "../sim/format";
import { freeSideCell, population } from "../sim/query";
import { foodPerSecond, hatchCost, popCap, storageCap } from "../sim/rules";
import { hatchBlock } from "../sim/actions";
import { fighterCount, forecast, twistOf } from "../sim/raid";
import { nextGoal } from "../sim/meta";
import { ANT_TYPES, type AntType, type GameState } from "../sim/types";
import { TRIPS } from "../sim/trips";
import { ranchFull, ranchOpen } from "../sim/ranch";

const T = config.texts;
/** The three ants on the bar; every other type hatches from the Ants panel. */
const BAR_ANTS: AntType[] = ["worker", "digger", "soldier"];

export function mountHud(): void {
  const top = document.querySelector("#top");
  const bar = document.querySelector("#bar");
  if (!top || !bar) return;
  // Each number explains itself when tapped.
  const chip = (id: string, tip: string): string => `<button type="button" id="${id}" class="chip c-${id}" data-tip="${tip}"><i></i><b></b></button>`;
  // Food carries its rate under it, so four numbers and ☰ fit one row on a phone.
  top.innerHTML = [`<button type="button" id="food" class="chip c-food" data-tip="${T.tipFood} ${T.tipRate}"><i></i><b></b><small id="rate"></small></button>`,
    chip("jelly", T.tipJelly), chip("pop", T.tipPop), chip("level", T.tipLevel),
    // The trip out: its clock, then "Unload!" once the ants are home (a tap opens the trips, or unloads).
    `<button type="button" id="tripchip" class="chip c-trip" hidden><i></i><b></b></button>`,
    // The aphids: how full of honeydew, then "Milk!" once they are full (a tap opens the ranch, or milks).
    `<button type="button" id="ranchchip" class="chip c-ranch" hidden><i></i><b></b></button>`,
    `<button type="button" id="burger" class="burger" data-menu aria-label="${T.menu}">☰</button>`].join("");
  bar.innerHTML = [
    ...BAR_ANTS.map((type) => `<button type="button" class="hatch h-${type}" data-hatch="${type}"><i class="ant-${type}"></i><span>${ANTS[type].name}</span><b id="cost-${type}"></b></button>`),
    `<button type="button" class="more" data-panel="ants"><i></i><span>${T.antsButton}</span></button>`,
    `<button type="button" data-build-here><i class="room-store"></i><span>Build</span></button>`,
  ].join("");
  // The top row grows to two lines when the trip or ranch chip shows: the goal line, the hint and the panels keep below it.
  new ResizeObserver(() => document.documentElement.style.setProperty("--top-h", `${(top as HTMLElement).offsetHeight}px`)).observe(top);
  const raid = document.createElement("div");
  raid.id = "raidhud"; raid.hidden = true;
  raid.innerHTML = `<div class="rh-top"><b class="rh-title"></b><span class="rh-left"></span></div>
    <div class="rh-bars"><div class="rh-bar foe"><i></i><span>${T.raidFoes}</span></div><div class="rh-bar ours"><i></i><span>${T.raidOurs}</span></div></div>
    <div class="rh-acts"><button type="button" data-call><i class="ic-call"></i><span>${T.call}</span><em></em></button><button type="button" data-trap><i class="ic-trap"></i><span>${T.trap}</span><em></em></button></div>`;
  document.body.append(raid);
}

/** Trips open with the first destination (☰ shows a dot until the first trip); the chip shows the trip out, and turns into Unload when it is home. */
function paintTrip(state: GameState): void {
  document.querySelector("#burger")?.classList.toggle("new", tripsNew(state));
  const chip = document.querySelector("#tripchip");
  if (!(chip instanceof HTMLElement)) return;
  const trip = state.trip;
  chip.hidden = !trip;
  if (!trip) return;
  const home = trip.left <= 0;
  chip.classList.toggle("home", home);
  if (home) { chip.dataset.unload = ""; delete chip.dataset.panel; } else { chip.dataset.panel = "trips"; delete chip.dataset.unload; }
  setText("#tripchip b", home ? T.tripUnload : `${Math.floor(trip.left / 60)}:${String(Math.floor(trip.left % 60)).padStart(2, "0")}`);
}

/** The ranch chip: hidden until the aphids arrive, then their honeydew, flashing "Milk!" when they are full. */
function paintRanch(state: GameState): void {
  const chip = document.querySelector("#ranchchip");
  if (!(chip instanceof HTMLElement)) return;
  chip.hidden = !ranchOpen(state) || state.aphids === 0;
  if (chip.hidden) return;
  const full = ranchFull(state);
  chip.classList.toggle("full", full);
  if (full) { chip.dataset.milk = ""; delete chip.dataset.panel; } else { chip.dataset.panel = "ranch"; delete chip.dataset.milk; }
  setText("#ranchchip b", full ? `🍯 ${T.ranchReady}` : `🍯 ${Math.floor(state.dew * 100)}%`);
}

/** The forecast is a small simulation: worked out once a second, not every frame. */
let forecastAt = -1e9, lastForecast = { win: true, soldiersMore: 0 };

export function paintHud(state: GameState): void {
  const cap = storageCap(state);
  setText("#food b", `${fmt(state.food)}/${fmt(cap)}`);
  setText("#rate", `+${foodPerSecond(state).toFixed(1)}/s`);
  setText("#jelly b", fmt(state.jelly));
  setText("#pop b", `${population(state)}/${popCap(state)}`);
  setText("#level b", `Lv ${state.colonyLevel}`);
  for (const type of BAR_ANTS) {
    setText(`#cost-${type}`, fmt(hatchCost(state, type)));
    const btn = document.querySelector(`[data-hatch="${type}"]`);
    btn?.classList.toggle("dim", hatchBlock(state, type) !== "");
  }
  // A dot on the Ants button while a type the colony has opened was never hatched.
  document.querySelector(".more")?.classList.toggle("new", ANT_TYPES.some((t) => !BAR_ANTS.includes(t) && ANTS[t].level <= state.colonyLevel && state.hatched[t] === 0));
  document.querySelector("#food")?.classList.toggle("flash", state.waste && state.activeMs > 60000);
  paintTrip(state);
  paintRanch(state);
  setText("#goal", goalLine(state));
  setText("#hint", hintText(state));
  document.querySelector("#hint")?.toggleAttribute("hidden", hintText(state) === "");
  const toast = document.querySelector("#toast");
  if (toast instanceof HTMLElement) {
    const show = state.toast !== "" && state.nowMs < state.toastUntil;
    toast.hidden = !show;
    toast.textContent = show ? state.toast : "";
  }
  paintRaid(state);
}

/** The next colony level's goal, and a look at what it opens: "Level 3: ... · opens the Leafcutter". */
function goalLine(state: GameState): string {
  const goal = nextGoal(state);
  if (!goal) return "";
  const next = ANT_TYPES.find((t) => ANTS[t].level === state.colonyLevel + 1);
  return next ? `${goal} · ${T.opens} ${ANTS[next].name}` : goal;
}

function hintText(state: GameState): string {
  if (state.warning > 0) {
    if (state.activeMs - forecastAt > 1000) { forecastAt = state.activeMs; lastForecast = forecast(state); }
    const when = `${T.raidSoon} ${Math.ceil(state.warning)}s.`;
    const kind = twistOf(state), seen = kind === "rear" && state.rearSeen === state.stats.raidsWon;
    const twist = (T.twist as Record<string, string>)[seen ? "rearKnown" : kind] ?? "";
    const odds = lastForecast.win ? T.forecastWin : T.forecastLose.replace("{n}", String(lastForecast.soldiersMore));
    return `${when} ${odds}${twist ? ` ${twist}` : ""}`;
  }
  if (state.raid) return "";
  const steps = [T.hintDig, T.hintHatch, freeSideCell(state) ? T.hintBuild : T.hintWaitDig, T.hintSoldier];
  return steps[state.tutorial] ?? "";
}

/** The raid bar: who is fighting, both sides' strength, and the queen's call and traps while the fight is on. */
function paintRaid(state: GameState): void {
  const box = document.querySelector("#raidhud");
  if (!(box instanceof HTMLElement)) return;
  const raid = state.raid;
  box.hidden = !raid || !!raid.outcome;
  if (!raid || raid.outcome) return;
  const living = raid.enemies.filter((e) => e.hp > 0);
  const names = new Map<string, number>();
  for (const e of living) names.set(e.name, (names.get(e.name) ?? 0) + 1);
  setText(".rh-title", `${T.raidTitle} ${[...names].map(([n, k]) => `${n} ×${k}`).join(", ")}`);
  setText(".rh-left", `${Math.max(0, Math.ceil(config.economy.raidSeconds - raid.elapsed))}s`);
  const foe = raid.enemies.reduce((n, e) => n + e.hp, 0) / Math.max(1, raid.enemies.reduce((n, e) => n + e.maxHp, 0));
  const ours = raid.guardMax > 0 ? raid.guardHp / raid.guardMax : 0;
  (box.querySelector(".foe i") as HTMLElement).style.width = `${foe * 100}%`;
  (box.querySelector(".ours i") as HTMLElement).style.width = `${Math.max(0, ours) * 100}%`;
  setText(".ours span", fighterCount(state) ? T.raidOurs : T.raidNone);
  const call = box.querySelector("[data-call]") as HTMLElement;
  call.classList.toggle("dim", raid.callCool > 0);
  call.classList.toggle("on", raid.callLeft > 0);
  setText("[data-call] em", raid.callLeft > 0 ? T.callOn : raid.callCool > 0 ? `${Math.ceil(raid.callCool)}s` : T.callReady);
  const trap = box.querySelector("[data-trap]") as HTMLElement;
  trap.classList.toggle("dim", raid.traps <= 0 || state.food < config.economy.trapCost);
  setText("[data-trap] em", `${raid.traps} · ${config.economy.trapCost} food`);
}

const tripsOpen = (state: GameState): boolean => TRIPS.some((s) => s.level <= state.colonyLevel);
const tripsNew = (state: GameState): boolean => tripsOpen(state) && state.trips === 0 && !state.trip;

/**
 * The ☰ sheet: every panel that is not on the bar, in large rows. Its buttons carry data-panel like the rest of the HUD, so the one click
 * handler opens them; the sheet closes on any choice, a tap outside or Escape.
 */
export function openMenu(state: GameState): void {
  document.querySelector(".veil")?.remove();
  const veil = document.createElement("div");
  veil.className = "veil";
  const item = (panel: string, icon: string, label: string, dot = false): string =>
    `<button type="button" class="item${dot ? " new" : ""}" data-panel="${panel}"><i class="${icon}"></i><span>${label}</span></button>`;
  veil.innerHTML = `<nav class="sheet" aria-label="${T.menu}">${[
    item("queen", "ant-queen", T.menuQueen),
    tripsOpen(state) ? item("trips", "ic-trip", T.tripsButton, tripsNew(state)) : "",
    item("book", "ic-book", T.menuBook),
    item("quests", "ic-quests", T.menuQuests),
    item("settings", "ic-settings", T.menuSettings),
  ].join("")}</nav>`;
  const close = (): void => { veil.remove(); removeEventListener("keydown", esc, true); };
  const esc = (e: KeyboardEvent): void => { if (e.key === "Escape") { e.stopImmediatePropagation(); close(); } };
  // A choice still bubbles on to the page's click handler (which opens its panel); the sheet just goes away.
  veil.addEventListener("click", (e) => { if (e.target === veil || (e.target instanceof Element && e.target.closest("button"))) close(); });
  addEventListener("keydown", esc, true);
  document.body.append(veil);
  (veil.querySelector("button") as HTMLButtonElement | null)?.focus({ preventScroll: true });
}

function setText(sel: string, text: string): void {
  const node = document.querySelector(sel);
  if (node && node.textContent !== text) node.textContent = text;
}
