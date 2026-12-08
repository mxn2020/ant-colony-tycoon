import shell from "@geenius/shell";
import { local, type Platform } from "./types";

let playing = false;
export const platform: Platform = {
  id: "hub",
  async init(version) { shell.init({ gameId: "ants", version }); },
  loaded() { shell.loading.done(); },
  gameplay(on) { if (on === playing) return; playing = on; if (on) shell.gameplay.start(); else shell.gameplay.stop(); },
  store: () => local,
  onMute() { /* the hub has no sound switch of its own */ },
  onPause(pause, resume) { shell.onPause(pause); shell.onResume(resume); },
  milestone: (id, value) => shell.milestone(id, value),
};
