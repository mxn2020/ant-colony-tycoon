import { config, type QueenId } from "../sim/config";
import { fmt } from "../sim/format";
import { roomAt } from "../sim/query";
import {
  mandibleCost,
  queenCost,
  roomCost,
  trailCost,
} from "../sim/rules";
import type { GameState, RoomType } from "../sim/types";

const roomTypes: RoomType[] = ["nursery", "store", "farm", "dorm", "barracks", "vault"];

let drawn = "";

export function paintPanel(state: GameState): void {
  const panel = document.querySelector("#panel");
  if (!(panel instanceof HTMLElement)) {
    return;
  }
  if (!state.panel) {
    panel.hidden = true;
    if (drawn !== "") {
      panel.innerHTML = "";
      drawn = "";
    }
    return;
  }
  const html = body(state);
  const sig = `${state.panel}|${html}`;
  panel.hidden = false;
  if (sig === drawn) {
    return;
  }
  drawn = sig;
  panel.innerHTML = html;
}

function body(state: GameState): string {
  if (state.panel === "build") {
    return buildBody(state);
  }
  if (state.panel === "queen") {
    return queenBody(state);
  }
  if (state.panel === "book") {
    return bookBody(state);
  }
  if (state.panel === "quests") {
    return questBody(state);
  }
  if (state.panel === "settings") {
    return settingsBody(state);
  }
  if (state.panel === "raid" && state.raid) {
    return raidBody(state);
  }
  if (state.panel === "welcome") {
    return welcomeBody(state);
  }
  return "";
}

function buildBody(state: GameState): string {
  const room = roomAt(state, state.buildCol, state.buildRow);
  const rows = roomTypes.map((type) => {
    if (room && room.type !== type) {
      return "";
    }
    const cost = roomCost(state, type, room && room.type === type ? room : null);
    const label = config.rooms[type].label;
    const verb = room ? "Upgrade" : "Build";
    return `<button type="button" data-build="${type}">${verb} ${label} ${fmt(cost)}</button>`;
  });
  return `<h2>${config.texts.build}</h2><div class="row">${rows.join("")}</div>${closeButton()}`;
}

function queenBody(state: GameState): string {
  const ids = Object.keys(config.queen) as QueenId[];
  const rows = ids.map((id) => {
    const level = state.queen[id] ?? 0;
    const cost = queenCost(id, level);
    const price = cost === null ? config.texts.maxed : `${cost} jelly`;
    return `<button type="button" data-queen="${id}">${config.queen[id].label} ${level} (${price})</button>`;
  });
  const trail = trailCost(state);
  const mandible = mandibleCost(state);
  rows.push(`<button type="button" data-trail>Trail ${state.trails} (${trail === null ? config.texts.maxed : fmt(trail)})</button>`);
  rows.push(`<button type="button" data-mandible>Mandibles ${state.mandibles} (${mandible === null ? config.texts.maxed : fmt(mandible)})</button>`);
  const rock = state.rockBreakers ? config.texts.maxed : fmt(config.economy.rockBreakerCost);
  rows.push(`<button type="button" data-rocks>Rock breakers (${rock})</button>`);
  return `<h2>${config.texts.queen}</h2><div class="row">${rows.join("")}</div>${closeButton()}`;
}

function bookBody(state: GameState): string {
  const ants = ["Worker", "Digger", "Soldier"].map((name) => `<p>${name}</p>`);
  const locked = config.texts.lockedAnts.map((name) => `<p>${name} (locked)</p>`);
  const found = state.treasures.length ? state.treasures.map((name) => `<p>${name}</p>`).join("") : "<p>No treasures yet</p>";
  return `<h2>${config.texts.book}</h2>${ants.join("")}${locked.join("")}<h2>Vault</h2>${found}${closeButton()}`;
}

function questBody(state: GameState): string {
  const rows = state.quests.map((quest) => {
    const label = `${quest.text} ${Math.floor(quest.have)}/${quest.need}`;
    if (quest.claimed) {
      return `<p>${label}</p>`;
    }
    if (quest.have >= quest.need) {
      return `<button type="button" data-claim="${quest.id}">${label}</button>`;
    }
    return `<p>${label}</p>`;
  });
  return `<h2>${config.texts.quests}</h2><p>Streak day ${state.streak}</p>${rows.join("")}${closeButton()}`;
}

function settingsBody(state: GameState): string {
  return [
    `<h2>${config.texts.settings}</h2>`,
    `<label>Music <input data-music type="range" min="0" max="1" step="0.1" value="${state.music}" /></label>`,
    `<label>Sound <input data-sfx type="range" min="0" max="1" step="0.1" value="${state.sfx}" /></label>`,
    `<div class="row"><button type="button" data-reset>${state.resetArm ? config.texts.resetSure : config.texts.reset}</button></div>`,
    `<p>Original procedural art and sound.</p>`,
    closeButton(),
  ].join("");
}

function raidBody(state: GameState): string {
  const raid = state.raid;
  if (!raid) {
    return "";
  }
  const title = raid.outcome === "win" ? config.texts.win : config.texts.lose;
  const loot = raid.outcome ? `Food ${fmt(raid.food)} Jelly ${fmt(raid.jelly)}` : "The fight is on";
  const actions = raid.outcome
    ? `<button type="button" data-close-raid>${config.texts.close}</button>`
    : `<button type="button" data-call>${config.texts.call}</button><button type="button" data-trap>${config.texts.trap} ${raid.traps}</button>`;
  return `<h2>${title}</h2><p>${loot}</p><div class="row">${actions}</div>`;
}

function welcomeBody(state: GameState): string {
  return [
    `<h2>${config.texts.welcome}</h2>`,
    `<p>Food waiting ${fmt(state.offlineFood)}</p>`,
    `<div class="row"><button type="button" data-collect>${config.texts.collect}</button></div>`,
  ].join("");
}

function closeButton(): string {
  return `<div class="row"><button type="button" data-close>${config.texts.close}</button></div>`;
}
