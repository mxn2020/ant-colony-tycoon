import { ANTS } from "../sim/config";
import { FIGHTERS } from "../sim/raid";
import type { AntType, GameState } from "../sim/types";
import { drawEnemy } from "./enemies";
import { blob, INK, rr, type Ctx } from "./draw";
import { QUEEN_ROW, TUNNEL } from "./layout";
import { burst } from "./fx";
import { drawAnt } from "./ants";
import type { View } from "./types";
import { fightHit } from "../audio/tones";

const MAX_SHOWN = 16;
const SIZE: Record<string, number> = { boss: 0.95, scorpion: 0.78, beetle: 0.68, spider: 0.62, wasp: 0.6, termite: 0.48 };

/** Moments the fight shows for a short while: a trap falling, the queen's call. Set by the event reactions. */
export const raidFx = { trapAt: -9, callAt: -9 };

/**
 * The fight, on screen. Raiders come over the grass and down the main tunnel in a line, each with a health bar; the
 * defenders meet the first one below the entrance, every kind of fighter the colony has, lunging and striking. Fire ants
 * spray the whole line, a trap drops a pebble on the leader, and the queen's call rings out in golden waves.
 */
export function drawRaid(c: Ctx, state: GameState, view: View): void {
  const raid = state.raid;
  if (!raid) return;
  const t = view.time;
  const progress = Math.min(1, raid.elapsed / 30);
  const cx = TUNNEL + 0.5, bottom = QUEEN_ROW - 0.2, front = raid.enemies.findIndex((e) => e.hp > 0);
  const at: { lead: { x: number; y: number } | null } = { lead: null };
  const line: Array<{ x: number; y: number }> = [];
  raid.enemies.forEach((enemy, n) => {
    // Living raiders close ranks behind the leader, held at the fighters while they still stand.
    const rank = raid.enemies.slice(0, n).filter((e) => e.hp > 0).length;
    const hold = raid.guardHp > 0 && !raid.outcome ? 2.2 : bottom;
    const pos = Math.min(hold, progress * (bottom + 3) - 2.2) - rank * 0.6;
    const onGrass = pos < 0.15;
    const x = onGrass ? cx + Math.min(5, 0.15 - pos + 0.5) : cx, y = onGrass ? 0.1 : Math.min(bottom, pos);
    if (enemy.hp <= 0) {
      if (!view.dead.has(enemy)) { view.dead.add(enemy); burst(view, x, y, 9); }
      return;
    }
    if (n >= MAX_SHOWN + front) return;
    const size = SIZE[enemy.kind] ?? 0.6;
    drawEnemy(c, enemy.kind, x, y, onGrass ? Math.PI : Math.PI / 2, size, t + n);
    hpBar(c, x, y - size * 0.55 - 0.08, enemy.hp / enemy.maxHp, enemy.boss);
    line.push({ x, y });
    if (n === front) at.lead = { x, y };
  });
  const lead = at.lead;
  if (!raid.outcome && lead) defenders(c, state, view, lead, line);
  // A trap: a pebble falls on the leader and cracks.
  const since = t - raidFx.trapAt;
  if (since < 0.6 && lead) {
    const { x, y } = lead, k = Math.min(1, since / 0.35);
    blob(c, x, y - 1.2 + k * 1.1, 0.24, 0.2, "#9A9CA4", 0.06);
    if (k >= 1 && since < 0.4) burst(view, x, y, 4);
  }
  // The queen's call: golden rings out of her chamber while it lasts.
  if (raid.callLeft > 0) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.8 + i / 3) % 1;
      c.beginPath(); c.arc(cx, QUEEN_ROW + 0.5, 0.5 + k * 3.5, 0, Math.PI * 2);
      c.lineWidth = 0.08 * (1 - k); c.strokeStyle = `rgba(255,213,74,${0.8 * (1 - k)})`; c.stroke();
    }
  }
}

/** Every kind of fighter the colony has, in a ring around the leading raider, lunging in turn; fire ants spray the line. */
function defenders(c: Ctx, state: GameState, view: View, lead: { x: number; y: number }, line: Array<{ x: number; y: number }>): void {
  const t = view.time;
  const crew: AntType[] = [];
  for (const type of FIGHTERS) for (let k = 0; k < Math.min(3, state.ants[type]); k++) crew.push(type);
  crew.slice(0, 8).forEach((kind, k) => {
    const side = k % 2 ? 1 : -1, row = Math.floor(k / 2), lunge = Math.max(0, Math.sin(t * 9 + k * 1.6)) * 0.22;
    const x = lead.x + side * (0.5 + row * 0.12 - lunge), y = lead.y + 0.45 - row * 0.3 + (kind === "scout" ? Math.sin(t * 5 + k) * 0.1 - 0.2 : 0);
    drawAnt(c, { kind, x, y, ang: side > 0 ? Math.PI : 0, size: 0.72 * ANTS[kind].size, phase: t * 9 + k, moving: true, carry: false });
    if (kind === "fire" && Math.sin(t * 4 + k) > 0.3) {
      // Acid arcs from the fire ant to every raider in the line.
      for (const e of line.slice(0, 5)) {
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + e.x) / 2, Math.min(y, e.y) - 0.4, e.x, e.y);
        c.lineWidth = 0.05; c.strokeStyle = "rgba(255,150,40,0.7)"; c.stroke();
      }
    }
  });
  if (crew.length && Math.random() < 0.15) { burst(view, lead.x + (Math.random() - 0.5) * 0.4, lead.y + (Math.random() - 0.5) * 0.3, 3); fightHit(); }
}

function hpBar(c: Ctx, x: number, y: number, k: number, boss: boolean): void {
  const w = boss ? 1 : 0.5;
  c.beginPath(); rr(c, x - w / 2, y - 0.05, w, 0.1, 0.05); c.fillStyle = "rgba(63,42,26,0.85)"; c.fill();
  c.beginPath(); rr(c, x - w / 2 + 0.015, y - 0.035, Math.max(0.02, (w - 0.03) * k), 0.07, 0.035); c.fillStyle = k > 0.5 ? "#7ED957" : k > 0.25 ? "#FFC857" : "#FF5A5A"; c.fill();
  c.lineWidth = 0.02; c.strokeStyle = INK; c.stroke();
}
