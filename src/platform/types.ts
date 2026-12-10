/** What the game needs from the site it runs on. One file per site; the build picks one (`#platform`), the other is never bundled. */
export interface Store { get(k: string): string | null; set(k: string, v: string): void; remove(k: string): void }
export interface Platform {
  readonly id: "hub" | "crazygames";
  /** Resolves when the site is ready: the save may live in the player's account there. */
  init(version: string): Promise<void>;
  loaded(): void;
  /** Real play has started or stopped. Repeats are ignored. */
  gameplay(on: boolean): void;
  store(): Store;
  /** The site's own sound switch, now and whenever it changes. */
  onMute(cb: (muted: boolean) => void): void;
  /** The site covers the game (another tab, an overlay) and gives it back. */
  onPause(pause: () => void, resume: () => void): void;
  milestone(id: string, value?: number | string): void;
}
/** The browser's own storage; private mode and a full quota are survived. */
export const local: Store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* quota */ } },
  remove: (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
