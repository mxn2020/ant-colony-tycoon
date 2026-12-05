import type { GameState } from "../sim/types";

let ctx: AudioContext | null = null;
let nextMusic = 0;

export function unlock(state: GameState): void {
  if (state.mute) {
    return;
  }
  if (!ctx) {
    ctx = new AudioContext();
  }
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
}

export function suspend(): void {
  if (ctx && ctx.state === "running") {
    void ctx.suspend();
  }
}

export function blip(state: GameState, freq: number): void {
  if (!ctx || state.mute || state.sfx <= 0) {
    return;
  }
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.value = 0.04 * state.sfx;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.08);
}

export function pumpMusic(state: GameState, now: number): void {
  if (!ctx || state.mute || document.hidden || state.music <= 0) {
    return;
  }
  if (now < nextMusic) {
    return;
  }
  nextMusic = now + 1200;
  const raid = state.raid && !state.raid.outcome;
  blip(state, raid ? 90 : 196);
}
