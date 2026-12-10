import { blip, unlock } from "../audio/tones";
import { buildHere, buildType, dismissRaid, rally, resetGame, trap, tryBuild, tryHatch } from "../sim/actions";
import { tryMandible, tryQueen, tryRocks, tryTrail } from "../sim/buys";
import { config, type QueenId } from "../sim/config";
import { claimQuest, collectOffline, toast } from "../sim/meta";
import { collectTrip, startTrip } from "../sim/trips";
import { buyAphid, milk } from "../sim/ranch";
import { clearGame } from "../sim/save";
import { ANT_TYPES, type AntType, type GameState } from "../sim/types";
import { openMenu } from "./hud";

export function onKey(state: GameState, event: KeyboardEvent, onSave: () => void): void {
  unlock(state);
  const digit = /^Digit([1-8])$/.exec(event.code);
  if (digit) {
    state.selected = ANT_TYPES[Number(digit[1]) - 1] ?? state.selected;
  } else if (event.code === "Space") {
    event.preventDefault();
    tryHatch(state, state.selected);
  } else if (event.code === "KeyD") {
    state.digMode = !state.digMode;
  } else if (event.code === "KeyB") {
    state.panel = state.panel === "build" ? "" : "build";
  } else if (event.code === "KeyQ") {
    state.panel = "queen";
  } else if (event.code === "KeyE") {
    state.panel = "book";
  } else if (event.code === "Escape") {
    state.panel = "";
  } else if (event.code === "KeyM") {
    state.mute = !state.mute;
  } else if (event.code === "KeyC") {
    rally(state);
  }
  onSave();
}

export function onClick(state: GameState, node: HTMLElement, onSave: () => void): void {
  unlock(state);
  const hatch = node.dataset.hatch;
  if (hatch && (ANT_TYPES as readonly string[]).includes(hatch)) {
    const type = hatch as AntType;
    state.selected = type;
    tryHatch(state, type);
    blip(state, 320);
  }
  if (node.dataset.tip) {
    toast(state, node.dataset.tip);
    state.toastUntil = state.nowMs + 4500;
  }
  if (node.dataset.buildHere !== undefined) {
    buildHere(state);
  }
  if (node.dataset.menu !== undefined) {
    openMenu(state);
  }
  if (node.dataset.panel) {
    state.panel = node.dataset.panel === state.panel ? "" : node.dataset.panel;
  }
  if (node.dataset.mute !== undefined) {
    state.mute = !state.mute;
  }
  if (node.dataset.close !== undefined) {
    state.panel = "";
  }
  const build = node.dataset.build;
  if (build) {
    const type = buildType(build);
    if (type) {
      tryBuild(state, type);
      blip(state, 280);
    }
  }
  const queen = node.dataset.queen;
  if (queen && queen in config.queen) {
    tryQueen(state, queen as QueenId);
  }
  if (node.dataset.trail !== undefined) {
    tryTrail(state);
  }
  if (node.dataset.mandible !== undefined) {
    tryMandible(state);
  }
  if (node.dataset.rocks !== undefined) {
    tryRocks(state);
  }
  if (node.dataset.claim) {
    claimQuest(state, node.dataset.claim);
  }
  if (node.dataset.trip) {
    startTrip(state, node.dataset.trip);
  }
  if (node.dataset.unload !== undefined) {
    collectTrip(state);
  }
  if (node.dataset.milk !== undefined) {
    milk(state);
  }
  if (node.dataset.aphid !== undefined) {
    buyAphid(state);
  }
  if (node.dataset.collect !== undefined) {
    collectOffline(state);
  }
  if (node.dataset.call !== undefined) {
    rally(state);
  }
  if (node.dataset.trap !== undefined) {
    trap(state);
  }
  if (node.dataset.closeRaid !== undefined) {
    dismissRaid(state);
  }
  if (node.dataset.reset !== undefined) {
    if (!state.resetArm) {
      state.resetArm = true;
    } else {
      clearGame();
      resetGame(state, Date.now());
    }
  }
  onSave();
}
