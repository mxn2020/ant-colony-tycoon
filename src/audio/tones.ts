import type { ColonyEvent } from "../sim/events";
import type { GameState } from "../sim/types";
import loops from "./files/loops.json";

/**
 * The game's sound: two music loops (the colony at work, and a march while a raid is on) and a sample for everything the
 * colony does, all rendered by tools/audio/render.py. The loops cross-fade when a raid starts and ends. Nothing loads before
 * the first tap (browsers need one), and a sound that hasn't loaded yet is simply skipped.
 */
const FILES = import.meta.glob("./files/*.mp3", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const url = (name: string) => FILES[`./files/${name}.mp3`];

type Sfx = "dig" | "food" | "hatch" | "build" | "treasure" | "level" | "quest" | "raid" | "won" | "lost" | "no" | "tap" | "trap" | "call" | "unlock" | "jelly" | "hit";
let ctx: AudioContext | null = null, musicBus: GainNode, sfxBus: GainNode;
const buffers = new Map<string, AudioBuffer>();
const tracks = {} as Record<"colony" | "raid", { gain: GainNode; source: AudioBufferSourceNode | null }>;
let vol = { music: 0.5, sfx: 0.8, mute: false }, war = false;
/** Hits during a fight come often: at most one every this many seconds. */
let lastHit = 0;

export function unlock(state: GameState): void {
  vol = { music: state.music, sfx: state.sfx, mute: state.mute };
  if (state.mute) return;
  if (!ctx) {
    ctx = new AudioContext();
    musicBus = ctx.createGain(); musicBus.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(ctx.destination);
    for (const name of ["colony", "raid"] as const) { const gain = ctx.createGain(); gain.gain.value = name === "colony" ? 1 : 0; gain.connect(musicBus); tracks[name] = { gain, source: null }; }
    void loadAll();
  }
  if (ctx.state === "suspended") void ctx.resume();
  mix();
}

async function loadAll(): Promise<void> {
  const c = ctx!;
  // The music first, so it starts as soon as possible; the effects after.
  const names = ["colony", "raid", ...loops.sfx.map((s) => `sfx-${s}`)];
  for (const name of names) {
    const src = url(name);
    if (!src) continue;
    try {
      const data = await (await fetch(src)).arrayBuffer();
      buffers.set(name, await c.decodeAudioData(data));
      if (name === "colony" || name === "raid") startLoop(name);
    } catch { /* a missing or undecodable file just stays silent */ }
  }
}

function startLoop(name: "colony" | "raid"): void {
  const c = ctx!, buffer = buffers.get(name), track = tracks[name];
  if (!buffer || track.source) return;
  const s = c.createBufferSource();
  s.buffer = buffer; s.loop = true; s.loopStart = 0; s.loopEnd = Math.min(buffer.duration, loops.loops[name]);
  s.connect(track.gain); s.start();
  track.source = s;
}

export function suspend(): void { if (ctx && ctx.state === "running") void ctx.suspend(); }

/** Follows the settings and the raid every frame: the march fades in while a raid is on. */
export function pumpMusic(state: GameState): void {
  vol = { music: state.music, sfx: state.sfx, mute: state.mute };
  const now = !!state.raid && !state.raid.outcome;
  if (ctx && now !== war) {
    war = now;
    const t = ctx.currentTime;
    for (const [name, on] of [["raid", war], ["colony", !war]] as const) {
      const g = tracks[name].gain.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? 1 : 0, t + 0.8);
    }
  }
  mix();
}

function mix(): void {
  if (!ctx) return;
  musicBus.gain.value = vol.mute ? 0 : vol.music * 0.9;
  sfxBus.gain.value = vol.mute ? 0 : vol.sfx;
}

/** Hears every effect played, before the mute and volume checks: used to score the preview videos. */
export const audioTap: { listen: ((name: Sfx, gain: number, rate: number) => void) | null } = { listen: null };

function play(name: Sfx, gain = 1, rate = 1): void {
  audioTap.listen?.(name, gain, rate);
  if (!ctx || vol.mute || vol.sfx <= 0 || ctx.state !== "running") return;
  const buffer = buffers.get(`sfx-${name}`);
  if (!buffer) return;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = gain;
  s.connect(g).connect(sfxBus); s.start();
}

/** The sound for what the colony just did. */
export function react(e: ColonyEvent): void {
  switch (e.k) {
    case "dug": play(e.food ? "food" : "dig", 0.8, 0.9 + Math.random() * 0.2); break;
    case "hatched": play("hatch", 0.7, 0.95 + Math.random() * 0.1); break;
    case "built": play("build"); break;
    case "treasure": play("treasure"); break;
    case "level": play("level"); break;
    case "quest": play("quest"); break;
    case "raid": play("raid"); break;
    case "won": play("won"); break;
    case "lost": play("lost"); break;
    case "no": play("no", 0.7); break;
    case "trap": play("trap"); break;
    case "call": play("call"); break;
    case "unlock": play("unlock"); break;
    case "jelly": play("jelly"); break;
    case "tripOut": play("build", 0.7, 1.15); break;
    case "tripHome": play("quest"); break;
    case "tripLoot": play("treasure"); break;
    case "ranchOpen": play("unlock"); break;
    case "dewFull": play("food", 0.6, 1.2); break;
    case "milk": play(e.jelly ? "jelly" : "food", 0.9, 0.9); break;
    case "aphid": play("hatch", 0.8, 1.2); break;
  }
}

/** A blow landing in a fight, now and then while the raiders and the fighters meet. */
export function fightHit(): void {
  if (!ctx || ctx.currentTime - lastHit < 0.22) return;
  lastHit = ctx.currentTime;
  play("hit", 0.5, 0.8 + Math.random() * 0.5);
}

/** The small click of a tap that did something; `freq` pitches it so different buttons sound a little different. */
export function blip(_state: GameState, freq: number): void { play("tap", 0.8, freq / 260); }
