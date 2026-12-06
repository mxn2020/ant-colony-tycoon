import shell from "@geenius/shell";
import { nullAds } from "./ads/nullAds";
import { pumpMusic, suspend, unlock } from "./audio/tones";
import { localPlatform } from "./platform/localPlatform";
import { ensureQuests } from "./sim/meta";
import { loadGame, saveGame } from "./sim/save";
import { step } from "./sim/tick";
import { bindInput } from "./ui/input";
import { mountHud, paintHud } from "./ui/hud";
import { paintPanel } from "./ui/panels";
import { makeView } from "./view/boot";
import { paintWorld, resize } from "./view/scene";

const canvas = document.querySelector("#view");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Missing view");
}

shell.init({ gameId: "ants", version: "0.1.0" });
// The hub shell pauses on a hidden tab or a hub overlay: the colony stops and the audio holds until resume.
let held = false;
shell.onPause(() => { held = true; saveGame(state); suspend(); });
shell.onResume(() => { held = false; last = performance.now(); unlock(state); });

const ads = nullAds();
const platform = localPlatform();
const state = loadGame(Date.now());
const view = makeView(canvas);
mountHud();
bindInput(state, view, () => saveGame(state));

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
    pumpMusic(state, now);
  }
  ensureQuests(state, Date.now());
  resize(view);
  paintWorld(state, view);
  paintHud(state);
  paintPanel(state);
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

void ads.showMidgame("boot").then((result) => {
  if (result === "shown" && platform.name !== "local") {
    suspend();
  }
});

shell.gameplay.start();
try { shell.loading.done(); } catch { /* portal notice can fail; the view is up */ }
requestAnimationFrame(frame);
