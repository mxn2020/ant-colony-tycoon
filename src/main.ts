import { platform } from "#platform";
import { nullAds } from "./ads/nullAds";
import { audioTap, pumpMusic, suspend, unlock } from "./audio/tones";
import { ensureQuests } from "./sim/meta";
import { loadGame, saveGame, useStore } from "./sim/save";
import { step } from "./sim/tick";
import { bindInput } from "./ui/input";
import { mountHud, paintHud } from "./ui/hud";
import { paintPanel } from "./ui/panels";
import { makeView } from "./view/boot";
import { paintWorld, resize } from "./view/scene";
import { paintSides } from "./view/sides";
import { playEvents } from "./view/react";
import { paintGuide } from "./ui/guide";
import { titleScreen } from "./ui/title";
import { hatchBlock, openBuild, toggleDig, tryBuild, tryHatch } from "./sim/actions";
import { forecast } from "./sim/raid";
import { nextGoal } from "./sim/meta";
import { mountIcons } from "./ui/icons";
import { bootStage, frameDone, installCrashGuard } from "./core/crash";
import { memoryStore, unlockAll, UNLOCK_ALL } from "./core/testmode";

const VERSION = "7.1.0";
installCrashGuard("ants", VERSION);

const canvas = document.querySelector("#view");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Missing view");
}

bootStage("sdk");
await platform.init(VERSION); // the save may live in the player's account, so nothing starts before the site is ready
bootStage("assets");
useStore(UNLOCK_ALL ? memoryStore() : platform.store());
// The site pauses on a hidden tab or its own overlay: the colony stops and the audio holds until resume.
let held = false;
platform.onPause(() => { held = true; saveGame(state); suspend(); }, () => { held = false; last = performance.now(); unlock(state); });

const ads = nullAds();
const state = loadGame(Date.now());
if (UNLOCK_ALL) unlockAll(state);
const view = makeView(canvas);
// The site's own sound switch: it can only silence the game, never turn on what the player switched off.
platform.onMute((off) => { if (off) { state.mute = true; suspend(); } });
mountIcons();
mountHud();
bindInput(state, view, () => saveGame(state));

/** When the player last did something: the ghost hand waits a moment before it helps. */
let lastInput = performance.now();
for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, () => { lastInput = performance.now(); });
titleScreen(() => { unlock(state); lastInput = performance.now(); bootStage("play"); });
bootStage("menu");
let last = performance.now();
let acc = 0;
let savedAt = 0;

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!document.hidden && !held) {
    acc += dt;
    while (acc >= 0.05) {
      step(state, 0.05);
      acc -= 0.05;
    }
    if (state.activeMs - savedAt > 10000) {
      savedAt = state.activeMs;
      saveGame(state);
    }
    pumpMusic(state);
  }
  ensureQuests(state, Date.now());
  resize(view);
  playEvents(view);
  paintWorld(state, view);
  paintSides(view);
  paintHud(state);
  document.body.classList.toggle("alarm", !!state.raid && !state.raid.outcome);
  paintPanel(state);
  paintGuide(state, view, performance.now() - lastInput);
  frameDone();
  requestAnimationFrame(frame);
}

window.addEventListener("resize", () => resize(view));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    saveGame(state);
    suspend();
  } else {
    unlock(state);
  }
});
window.addEventListener("pagehide", () => saveGame(state));

void ads.showMidgame("boot");

platform.gameplay(true);
platform.loaded();
requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has("debug")) (window as unknown as { game: object }).game = { state, view, step: (s: number) => { for (let i = 0; i < s * 20; i++) step(state, 0.05); }, sim: { tryHatch, tryBuild, toggleDig, openBuild, forecast, hatchBlock, nextGoal }, audioTap };
