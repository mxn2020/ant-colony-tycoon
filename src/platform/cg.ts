import { local, type Platform, type Store } from "./types";

/** The parts of the CrazyGames SDK (v3) this game uses. The page loads it before the game. */
interface Sdk {
  readonly environment: "crazygames" | "local" | "disabled";
  init(): Promise<void>;
  game: { settings?: { muteAudio?: boolean }; addSettingsChangeListener(cb: (s: { muteAudio?: boolean }) => void): void; loadingStart(): void; loadingStop(): void; gameplayStart(): void; gameplayStop(): void };
  data: { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
}
const INIT_LIMIT_MS = 8000, GAP_MS = 1100; // the SDK drops a gameplay call that follows the same one within a second
/** Set once the SDK is ready. Stays null when it is blocked or the page is opened on its own; the game then runs without it. */
let sdk: Sdk | null = null, playing = false, toldAt = -Infinity;
const call = <T>(f: (s: Sdk) => T): T | undefined => { try { return sdk ? f(sdk) : undefined; } catch (e) { console.warn("CrazyGames SDK:", e); return undefined; } };
/** Saves follow the player's CrazyGames account ("Progress save: Data Module" in the submission form). */
const account: Store = { get: (k) => call((s) => s.data.getItem(k)) ?? null, set: (k, v) => { call((s) => s.data.setItem(k, v)); }, remove: (k) => { call((s) => s.data.removeItem(k)); } };

export const platform: Platform = {
  id: "crazygames",
  async init() {
    const s = (window as unknown as { CrazyGames?: { SDK: Sdk } }).CrazyGames?.SDK, alone = window.self === window.top && location.hostname !== "localhost";
    if (!s || alone) return; // CrazyGames always shows games in a frame; opened directly, the SDK would never answer
    try {
      const ready = await Promise.race([s.init().then(() => true), new Promise<false>((r) => setTimeout(() => r(false), INIT_LIMIT_MS))]);
      if (ready && s.environment !== "disabled") sdk = s;
    } catch (e) { console.warn("CrazyGames SDK:", e); }
    call((q) => q.game.loadingStart());
  },
  loaded() { call((s) => s.game.loadingStop()); },
  gameplay(on) {
    const now = performance.now();
    if (on === playing || now - toldAt < GAP_MS) return; // the next frame asks again
    playing = on; toldAt = now;
    call((s) => (on ? s.game.gameplayStart() : s.game.gameplayStop()));
  },
  store: () => (sdk ? account : local),
  onMute(cb) { cb(call((s) => s.game.settings?.muteAudio) ?? false); call((s) => s.game.addSettingsChangeListener((q) => cb(q.muteAudio ?? false))); },
  onPause() { /* CrazyGames covers the game itself while it is away */ },
  milestone() { /* no tracker in this build */ },
};
