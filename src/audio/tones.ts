import type { ColonyEvent } from "../sim/events";
import type { GameState } from "../sim/types";

/**
 * All sound, made by code: a cozy marimba tune for the colony that turns into a tense march while a raid is on,
 * and a sound for everything the colony does. Notes are scheduled a little ahead, so the beat stays steady.
 */
let ctx: AudioContext | null = null, music: GainNode, sfx: GainNode, noise: AudioBuffer, step = 0, at = 0, raid = false;
let vol = { music: 0.5, sfx: 0.8, mute: false };
const CALM = { bpm: 96, root: 196, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], tune: [7, null, 9, 7, 4, null, 2, 4, 7, null, 12, null, 9, 7, null, null] };
const WAR = { bpm: 132, root: 146.8, chords: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], tune: [0, null, 3, null, 7, null, 6, null, 3, null, 0, null, -2, null, null, null] };

export function unlock(state: GameState): void {
  vol = { music: state.music, sfx: state.sfx, mute: state.mute };
  if (state.mute) return;
  if (!ctx) {
    ctx = new AudioContext();
    music = ctx.createGain(); music.connect(ctx.destination); sfx = ctx.createGain(); sfx.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    window.setInterval(plan, 50);
  }
  if (ctx.state === "suspended") void ctx.resume();
  mix();
}
export function suspend(): void { if (ctx && ctx.state === "running") void ctx.suspend(); }
/** Follows the settings and the raid every frame. */
export function pumpMusic(state: GameState): void {
  vol = { music: state.music, sfx: state.sfx, mute: state.mute };
  const war = !!state.raid && !state.raid.outcome;
  if (war !== raid) { raid = war; step = 0; }
  mix();
}
function mix(): void {
  if (!ctx) return;
  music.gain.value = vol.mute ? 0 : vol.music * 2.2; sfx.gain.value = vol.mute ? 0 : vol.sfx * 2;
}

function plan(): void {
  const c = ctx!; if (c.state !== "running") { at = c.currentTime + 0.1; return; }
  const T = raid ? WAR : CALM, s16 = 60 / T.bpm / 4;
  if (at < c.currentTime) at = c.currentTime + 0.03;
  while (at < c.currentTime + 0.25) {
    const i = step, bar = Math.floor(i / 16) % 4, ch = T.chords[bar]!, hz = (n: number, o = 1) => T.root * o * 2 ** (n / 12);
    if (i % 8 === 0) tone(hz(ch[0]!, 0.5), at, s16 * 6, "triangle", 0.22, music);
    if (i % 4 === 2) for (const n of ch) tone(hz(n, 2), at, s16 * 1.2, "sine", 0.035, music);
    const n = T.tune[i % 16]; if (n !== null && n !== undefined) mallet(hz(n + ch[0]!, 2), at, music, raid ? 0.06 : 0.09);
    if (raid) { if (i % 4 === 0) kick(at); if (i % 8 === 4) hiss(at, 0.12, 1500, 0.2, music); hiss(at, 0.03, 7000, 0.04, music); }
    else if (i % 4 === 2) hiss(at, 0.04, 6000, 0.05, music);
    if (!raid && i % 32 === 13) { tone(2600, at, 0.03, "sine", 0.04, music, 3400); tone(2900, at + 0.05, 0.03, "sine", 0.035, music, 2400); } // ant chatter
    at += s16; step = (i + 1) % 64;
  }
}
function tone(f: number, t: number, d: number, type: OscillatorType, g: number, out: AudioNode, to = 0): void {
  const c = ctx!, o = c.createOscillator(), e = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.008); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(e).connect(out); o.start(t); o.stop(t + d + 0.02);
}
/** A wooden mallet: a quick bright attack over a soft body. */
function mallet(f: number, t: number, out: AudioNode, g: number): void { tone(f, t, 0.35, "sine", g, out); tone(f * 4, t, 0.05, "triangle", g * 0.4, out); }
function kick(t: number): void { tone(130, t, 0.18, "sine", 0.4, music, 45); }
function hiss(t: number, d: number, f: number, g: number, out: AudioNode): void {
  const c = ctx!, s = c.createBufferSource(), fl = c.createBiquadFilter(), e = c.createGain();
  s.buffer = noise; fl.type = "bandpass"; fl.frequency.value = f; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl).connect(e).connect(out); s.start(t, Math.random() * 0.2); s.stop(t + d + 0.02);
}

/** A sound for what the colony just did. */
export function react(e: ColonyEvent): void {
  if (!ctx || vol.mute || vol.sfx <= 0 || ctx.state !== "running") return;
  const t = ctx.currentTime, arp = (fs: number[], gap: number, g: number) => fs.forEach((f, i) => mallet(f, t + i * gap, sfx, g));
  if (e.k === "dug") { hiss(t, 0.09, 900, 0.4, sfx); tone(140, t, 0.08, "triangle", 0.15, sfx, 90); if (e.food) arp([988, 1319], 0.06, 0.1); }
  else if (e.k === "hatched") tone(500, t, 0.14, "sine", 0.18, sfx, 900);
  else if (e.k === "built") { for (let i = 0; i < 3; i++) hiss(t + i * 0.08, 0.06, 600, 0.3, sfx); arp([523, 659, 784], 0.08, 0.12); }
  else if (e.k === "treasure") arp([784, 988, 1175, 1568], 0.07, 0.14);
  else if (e.k === "level") arp([523, 659, 784, 1047, 1319], 0.09, 0.15);
  else if (e.k === "quest") arp([659, 880, 1175], 0.08, 0.13);
  else if (e.k === "raid") { tone(220, t, 0.5, "sawtooth", 0.08, sfx, 160); tone(220, t + 0.5, 0.5, "sawtooth", 0.08, sfx, 160); }
  else if (e.k === "won") arp([392, 523, 659, 784, 1047], 0.1, 0.15);
  else if (e.k === "lost") arp([392, 330, 262], 0.18, 0.12);
  else if (e.k === "no") tone(160, t, 0.12, "square", 0.05, sfx, 120);
}
/** The small click of a tap that did something. */
export function blip(_state: GameState, freq: number): void { if (ctx && !vol.mute && ctx.state === "running") tone(freq * 2, ctx.currentTime, 0.05, "triangle", 0.08 * vol.sfx, sfx); }
