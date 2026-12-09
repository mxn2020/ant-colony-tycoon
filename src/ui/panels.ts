import { ANTS, config, type QueenId } from "../sim/config";
import { fmt } from "../sim/format";
import { roomAt } from "../sim/query";
import { hatchBlock } from "../sim/actions";
import { hatchCost, mandibleCost, queenCost, roomCost, trailCost } from "../sim/rules";
import { TRIPS, crew, tripBlock, tripReward } from "../sim/trips";
import { aphidCost, milkLoot } from "../sim/ranch";
import { ANT_TYPES, type EnemyKind, type GameState, type RoomType } from "../sim/types";

const T = config.texts;
const roomTypes: RoomType[] = ["store", "nursery", "farm", "dorm", "barracks", "vault"];
const ENEMIES = config.raids as Record<EnemyKind, { name: string; level: number; desc: string }>;

let drawn = "";

export function paintPanel(state: GameState): void {
  const panel = document.querySelector("#panel");
  if (!(panel instanceof HTMLElement)) return;
  if (!state.panel) {
    panel.hidden = true;
    if (drawn !== "") { panel.innerHTML = ""; drawn = ""; }
    return;
  }
  const html = body(state);
  const sig = `${state.panel}|${html}`;
  panel.hidden = false;
  if (sig === drawn) return;
  drawn = sig;
  panel.innerHTML = card(html, state.panel);
}

/** A cream card: a header bar (the first h2) with a close button when the panel can be closed, then the body. */
function card(html: string, panel: string): string {
  const end = html.indexOf("</h2>");
  const title = end < 0 ? "" : html.slice(0, end + 5);
  const rest = end < 0 ? html : html.slice(end + 5);
  // Back sits in the same top-left place on every panel that can be closed.
  // and ☰ in the top-right, so every place in the game stays one tap away.
  const closable = panel !== "raid" && panel !== "welcome";
  const back = closable ? `<button type="button" class="back" data-close aria-label="Back">&lsaquo;</button>` : "";
  const menu = closable ? `<button type="button" class="burger" data-menu aria-label="${T.menu}">☰</button>` : "";
  return `<div class="card p-${panel}"><div class="head${closable ? " bar" : ""}">${back}${title}${menu}</div><div class="content">${rest.replaceAll(/<h2>/g, `<h2 class="sub">`)}</div></div>`;
}

function body(state: GameState): string {
  switch (state.panel) {
    case "ants": return antsBody(state);
    case "build": return buildBody(state);
    case "queen": return queenBody(state);
    case "book": return bookBody(state);
    case "quests": return questBody(state);
    case "settings": return settingsBody(state);
    case "raid": return state.raid ? raidBody(state) : "";
    case "welcome": return welcomeBody(state);
    case "trips": return tripsBody(state);
    case "ranch": return ranchBody(state);
    default: return "";
  }
}

/**
 * One row: an icon, a name with a line on what it does, and on the right either an action button (with its price) or a note.
 * `dim` greys the button when it can't be bought yet but still lets it explain why when tapped.
 */
function row(icon: string, name: string, desc: string, action: string, extra = ""): string {
  return `<div class="row ${extra}"><i class="ic ${icon}"></i><div class="txt"><b>${name}</b><small>${desc}</small></div>${action}</div>`;
}
const btn = (data: string, label: string, dim: boolean) => `<button type="button" ${data}${dim ? ` class="dim"` : ""}>${label}</button>`;
const note = (text: string) => `<span class="note">${text}</span>`;

function antsBody(state: GameState): string {
  const rows = ANT_TYPES.map((type) => {
    const spec = ANTS[type];
    if (state.colonyLevel < spec.level) return row(`ant ant-${type} locked`, spec.name, spec.desc, note(T.antLocked.replace("{n}", String(spec.level))), "locked");
    const block = hatchBlock(state, type);
    const label = `${T.hatchBtn} <em>${fmt(hatchCost(state, type))}</em>`;
    return row(`ant ant-${type}`, `${spec.name} <span class="count">${T.owned.replace("{n}", String(state.ants[type]))}</span>`, block && block !== T.poor ? `${spec.desc} <span class="why">${block}</span>` : spec.desc, btn(`data-hatch="${type}"`, label, block !== ""));
  });
  return `<h2>${T.antsButton}</h2><div class="rows">${rows.join("")}</div>`;
}

function buildBody(state: GameState): string {
  const room = roomAt(state, state.buildCol, state.buildRow);
  const types = room ? [room.type] : roomTypes;
  const rows = types.map((type) => {
    const spec = config.rooms[type] as { label: string; desc: string; maxLevel: number };
    const own = room && room.type === type ? room : null;
    if (own && own.level >= spec.maxLevel) return row(`room room-${type}`, `${spec.label} ${own.level}`, spec.desc, note(T.maxed));
    const cost = roomCost(state, type, own);
    const verb = own ? T.upgradeHere : T.buildBtn;
    const tag = state.tutorial === 2 && type === "store" ? "pick" : "";
    return row(`room room-${type}`, own ? `${spec.label} ${own.level} → ${own.level + 1}` : spec.label, spec.desc, btn(`data-build="${type}"`, `${verb} <em>${fmt(cost)}</em>`, state.food < cost), tag);
  });
  return `<h2>${room ? T.upgradeHere : T.buildHere}</h2><div class="rows">${rows.join("")}</div>`;
}

function queenBody(state: GameState): string {
  const ids = Object.keys(config.queen) as QueenId[];
  const rows = ids.map((id) => {
    const spec = config.queen[id] as { label: string; desc: string };
    const level = state.queen[id] ?? 0, cost = queenCost(id, level);
    return row(`queen q-${id}`, `${spec.label} <span class="count">${level}</span>`, spec.desc, cost === null ? note(T.maxed) : btn(`data-queen="${id}"`, `<em class="jelly">${cost}</em>`, state.jelly < cost));
  });
  const trail = trailCost(state), mandible = mandibleCost(state);
  rows.push(row("upg u-trail", `Scent trails <span class="count">${state.trails}</span>`, `Each trail lets ${config.economy.trailSize} workers gather at full speed.`, trail === null ? note(T.maxed) : btn("data-trail", `<em>${fmt(trail)}</em>`, state.food < trail)));
  rows.push(row("upg u-mandible", `Mandibles <span class="count">${state.mandibles}</span>`, "Every ant digs 20% faster per level.", mandible === null ? note(T.maxed) : btn("data-mandible", `<em>${fmt(mandible)}</em>`, state.food < mandible)));
  rows.push(row("upg u-rocks", "Rock breakers", "Rocks dig as easily as the soil around them.", state.rockBreakers ? note(T.maxed) : btn("data-rocks", `<em>${fmt(config.economy.rockBreakerCost)}</em>`, state.food < config.economy.rockBreakerCost)));
  return `<h2>${T.queen}</h2><div class="rows">${rows.join("")}</div>`;
}

function bookBody(state: GameState): string {
  const ants = ANT_TYPES.map((type) => {
    const spec = ANTS[type], open = state.colonyLevel >= spec.level;
    return row(`ant ant-${type}${open ? "" : " locked"}`, open ? spec.name : "???", open ? spec.desc : T.antLocked.replace("{n}", String(spec.level)), "", open ? "" : "locked");
  });
  const foes = (Object.keys(ENEMIES) as EnemyKind[]).map((kind) => {
    const e = ENEMIES[kind], met = state.colonyLevel >= e.level;
    return row(`foe foe-${kind}${met ? "" : " locked"}`, met ? e.name : "???", met ? e.desc : T.antLocked.replace("{n}", String(e.level)).replace("Opens", "Comes"), "", met ? "" : "locked");
  });
  const found = state.treasures.length ? state.treasures.map((name) => `<span class="gem">${name}</span>`).join("") : `<small>${T.noTreasures}</small>`;
  return `<h2>${T.book}</h2><div class="rows">${ants.join("")}</div><h2>${T.enemiesMet}</h2><div class="rows">${foes.join("")}</div><h2>${T.treasuresTitle}</h2><div class="gems">${found}</div>`;
}

function questBody(state: GameState): string {
  const rows = state.quests.map((quest) => {
    const have = Math.floor(quest.have), done = quest.have >= quest.need;
    const bar = `<span class="prog"><i style="width:${Math.min(100, (quest.have / quest.need) * 100)}%"></i></span>`;
    const action = quest.claimed ? note("✓") : done ? btn(`data-claim="${quest.id}"`, T.claim, false) : note(`${have}/${quest.need}`);
    return row(`quest${done ? " done" : ""}`, quest.text, bar, action);
  });
  return `<h2>${T.quests}</h2><p class="streak">${T.streakLine.replace("{n}", String(state.streak))}</p><div class="rows">${rows.join("")}</div>`;
}

function settingsBody(state: GameState): string {
  return [
    `<h2>${T.settings}</h2>`,
    `<label>Music <input data-music type="range" min="0" max="1" step="0.1" value="${state.music}" /></label>`,
    `<label>Sound <input data-sfx type="range" min="0" max="1" step="0.1" value="${state.sfx}" /></label>`,
    `<div class="rows">${btn("data-mute", state.mute ? T.unmute : T.mute, false)}${btn("data-reset", state.resetArm ? T.resetSure : T.reset, false)}</div>`,
  ].join("");
}

/** The result of a raid, unmistakable: won with the loot, or lost with what it cost and the one tip that would help most. */
function raidBody(state: GameState): string {
  const raid = state.raid;
  if (!raid) return "";
  if (raid.outcome === "win") {
    return `<h2>${T.raidWinTitle}</h2><div class="result win"><i class="ic big-win"></i><p>${T.won.replace("{food}", fmt(raid.food)).replace("{jelly}", fmt(raid.jelly))}</p></div><div class="rows">${btn("data-close-raid", T.close, false)}</div>`;
  }
  return `<h2>${T.raidLoseTitle}</h2><div class="result lose"><i class="ic big-lose"></i><p>${T.stolen.replace("{n}", fmt(raid.stolen))}</p>${raid.fallen ? `<p>${T.fallen.replace("{n}", String(raid.fallen))}</p>` : ""}${raid.trampled ? `<p>${T.trampled.replace("{n}", String(raid.trampled))}</p>` : ""}<p class="tip">${raid.tip}</p></div><div class="rows">${btn("data-close-raid", T.close, false)}</div>`;
}

/** Mm:ss for a trip's clock. */
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.ceil(s % 60) === 60 ? 0 : Math.ceil(s % 60)).padStart(2, "0")}`;
/** What a trip brings, as a line: food, jelly, a treasure. */
const loot = (r: { food: number; jelly: number; treasure: string | null }) => [`${fmt(r.food)} food`, r.jelly ? `${r.jelly} jelly` : "", r.treasure ? r.treasure : ""].filter(Boolean).join(" · ");

/** The trips: the one out (or home, to unload) on top, then every destination with its crew, time and load. */
function tripsBody(state: GameState): string {
  const out = state.trip, spec = out ? TRIPS.find((s) => s.id === out.id) : null;
  const head = out && spec
    ? `<div class="trip-out ${out.left > 0 ? "" : "home"}"><i class="ic ic-trip"></i><div class="txt"><b>${out.left > 0 ? T.tripOutTitle : T.tripHome.split("!")[0] + "!"}</b><small>${spec.name} · ${loot(out)}</small>${out.left > 0 ? `<span class="track"><em style="width:${Math.round((1 - out.left / out.total) * 100)}%"></em></span>` : ""}</div>${out.left > 0 ? note(clock(out.left)) : btn("data-unload", T.tripUnload, false)}</div>`
    : "";
  const rows = TRIPS.map((s) => {
    if (state.colonyLevel < s.level) return row("ic ic-trip locked", s.name, s.desc, note(T.tripLocked.replace("{n}", String(s.level))), "locked");
    const why = tripBlock(state, s);
    const desc = `${s.desc}<br>${T.tripTakes.replace("{who}", crew(s)).replace("{min}", String(s.minutes))} · <b>${T.tripBrings} ${loot(tripReward(state, s))}</b>${why && !state.trip ? ` <span class="why">${why}</span>` : ""}`;
    return row("ic ic-trip", s.name, desc, btn(`data-trip="${s.id}"`, T.tripGo, why !== ""));
  });
  return `<h2>${T.tripsTitle}</h2><p>${T.tripsIntro}</p>${head}<div class="rows">${rows.join("")}</div><p class="made">${T.tripMade.replace("{n}", String(state.trips))}</p>`;
}

/** The ranch: the herd and its honeydew with a Milk button (and what it brings now), then one more aphid. */
function ranchBody(state: GameState): string {
  const A = config.aphids, loot = milkLoot(state), cost = aphidCost(state), pct = Math.floor(state.dew * 100);
  const gain = [`${fmt(loot.food)} food`, loot.jelly ? `${loot.jelly} jelly` : ""].filter(Boolean).join(" · ");
  const herd = `<div class="trip-out ranch-herd ${state.dew >= 1 ? "home" : ""}"><i class="ic ic-ranch"></i><div class="txt"><b>${T.ranchHerd.replace("{n}", String(state.aphids)).replace("{max}", String(A.max))}</b>`
    + `<small>${T.ranchFill.replace("{p}", String(pct))} · ${T.ranchMilkFor.replace("{loot}", gain)}</small><span class="track"><em style="width:${pct}%"></em></span></div>`
    + `${btn("data-milk", T.ranchMilk, state.dew < A.minFill)}</div>`;
  const more = cost === null ? row("ic ic-ranch", T.ranchBuy, T.ranchBuyDesc, note(T.ranchMax))
    : row("ic ic-ranch", T.ranchBuy, T.ranchBuyDesc, btn("data-aphid", `${fmt(cost)} food`, state.food < cost));
  return `<h2>${T.ranchTitle}</h2><p>${T.ranchIntro}</p>${herd}<div class="rows">${more}</div><p class="made">${T.ranchMade.replace("{n}", String(state.milkings))}</p>`;
}

function welcomeBody(state: GameState): string {
  return [
    `<h2>${T.welcome}</h2>`,
    `<p>Food waiting ${fmt(state.offlineFood)}</p>`,
    `<div class="rows">${btn("data-collect", T.collect, false)}</div>`,
  ].join("");
}
