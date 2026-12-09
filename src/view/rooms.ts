import { storageCap } from "../sim/rules";
import type { AntType, GameState, Room } from "../sim/types";
import { drawAnt } from "./ants";
import { blob, INK, rng, text, type Ctx } from "./draw";
import { QUEEN_ROW, TUNNEL } from "./layout";
import { drawIcon } from "./roomIcons";
import type { View } from "./types";

/** Each chamber has its own light: warm for food, soft pink for the brood, green for the fungus, red for the soldiers, gold for the vault. */
const LOOK: Record<string, [glow: string, inner: string, rim: string]> = {
  queen: ["216,120,255", "#F6D8FF", "#C58BEA"], nursery: ["255,170,200", "#FFF0F4", "#FFB8CF"], store: ["255,200,87", "#FFE9A8", "#FFC857"],
  farm: ["120,230,150", "#D8FFD8", "#6FCB7A"], dorm: ["130,180,255", "#E4F0FF", "#8FB8FF"], barracks: ["255,110,90", "#FFE0D8", "#E8735A"], vault: ["255,215,90", "#FFF6C8", "#E8B830"],
};
/** Who lives in each chamber and pokes about in it. */
const RESIDENT: Record<string, AntType> = { nursery: "nurse", store: "worker", farm: "leafcutter", dorm: "worker", barracks: "soldier", vault: "worker" };

/** The cave: a lit hollow that bulges a little into the soil, with a soft shadow under its roof and a flat floor. */
function chamber(c: Ctx, col: number, row: number, t: number, damaged: boolean, kind: string, big = 1): void {
  const [glowRgb, inner, rim] = LOOK[kind] ?? LOOK.store!;
  const pulse = 0.5 + Math.sin(t * 2 + col) * 0.5;
  const cx = col + 0.5, cy = row + 0.48, rx = 0.6 * big, ry = 0.5 * big;
  if (!damaged) {
    const glow = c.createRadialGradient(cx, cy, 0.2, cx, cy, 1.4 * big);
    glow.addColorStop(0, `rgba(${glowRgb},${0.34 + pulse * 0.14})`);
    glow.addColorStop(1, `rgba(${glowRgb},0)`);
    c.fillStyle = glow;
    c.fillRect(col - 1.2, row - 1.2, 3.4, 3.4);
  }
  // The dark rim of dug earth around the hollow.
  c.beginPath(); c.ellipse(cx, cy, rx + 0.07, ry + 0.07, 0, 0, Math.PI * 2); c.fillStyle = "rgba(40,24,12,0.6)"; c.fill();
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  const g = c.createRadialGradient(cx, cy + 0.1, 0.05, cx, cy, rx);
  g.addColorStop(0, inner); g.addColorStop(1, rim);
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  // The roof's shadow and the floor.
  const roof = c.createLinearGradient(0, cy - ry, 0, cy);
  roof.addColorStop(0, "rgba(40,24,12,0.35)"); roof.addColorStop(1, "rgba(40,24,12,0)");
  c.fillStyle = roof; c.fillRect(cx - rx, cy - ry, rx * 2, ry);
  c.fillStyle = "rgba(94,59,36,0.28)"; c.fillRect(cx - rx, row + 0.84, rx * 2, 0.3);
  c.restore();
  c.lineWidth = 0.07; c.strokeStyle = INK;
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.stroke();
}

/** What lies in a chamber, more of it as it grows: food piles, eggs in cradles, fungus, leaf beds, banners, treasure. */
function furnish(c: Ctx, state: GameState, room: Room, t: number): void {
  const x = room.col, y = room.row, floor = y + 0.86, r = rng(room.col, room.row);
  if (room.type === "store") {
    const fill = Math.min(1, state.food / Math.max(1, storageCap(state)));
    const piles = 2 + room.level;
    for (let i = 0; i < piles; i++) {
      const px = x + 0.18 + (i / Math.max(1, piles - 1)) * 0.64, h = (0.08 + fill * 0.22) * (0.7 + r() * 0.5);
      c.beginPath(); c.ellipse(px, floor, 0.12, h, 0, Math.PI, 0); c.fillStyle = "#E8A93A"; c.fill(); c.lineWidth = 0.025; c.strokeStyle = INK; c.stroke();
      blob(c, px - 0.03, floor - h * 0.6, 0.03, 0.02, "#FFF3D6", 0);
    }
  } else if (room.type === "nursery") {
    const eggs = state.jobs.filter((j) => j.roomId === room.id).length;
    const cradles = 2 + room.level;
    for (let i = 0; i < cradles; i++) {
      const ex = x + 0.2 + (i / Math.max(1, cradles - 1)) * 0.6;
      c.beginPath(); c.ellipse(ex, floor - 0.02, 0.09, 0.04, 0, 0, Math.PI); c.fillStyle = "#C9A27A"; c.fill(); c.lineWidth = 0.02; c.strokeStyle = INK; c.stroke();
      if (i < eggs) {
        const wob = Math.sin(t * 6 + i) * 0.03;
        c.save(); c.translate(ex, floor - 0.08); c.rotate(wob);
        blob(c, 0, 0, 0.055, 0.075, "#FFFFFF", 0.02); blob(c, -0.015, -0.025, 0.015, 0.02, "rgba(255,180,210,0.7)", 0);
        c.restore();
      }
    }
  } else if (room.type === "farm") {
    for (let i = 0; i < 2 + room.level; i++) {
      const fx = x + 0.17 + r() * 0.66, h = 0.12 + r() * 0.14, cap = 0.06 + r() * 0.05;
      c.fillStyle = "#F4ECD8"; c.fillRect(fx - 0.015, floor - h, 0.03, h);
      blob(c, fx, floor - h, cap * 1.4, cap, i % 2 ? "#FF8FD0" : "#7ED957", 0.02);
    }
    for (let i = 0; i < 5; i++) { const k = (t * 0.4 + i * 0.2) % 1; c.fillStyle = `rgba(200,255,200,${1 - k})`; c.beginPath(); c.arc(x + 0.2 + i * 0.15, floor - 0.15 - k * 0.5, 0.025, 0, Math.PI * 2); c.fill(); }
  } else if (room.type === "dorm") {
    for (let i = 0; i < 3; i++) { const bx = x + 0.22 + i * 0.28; c.beginPath(); c.ellipse(bx, floor - 0.02, 0.12, 0.05, 0, 0, Math.PI * 2); c.fillStyle = "#7CC254"; c.fill(); c.lineWidth = 0.02; c.strokeStyle = INK; c.stroke(); }
    const k = (t * 0.5) % 1;
    c.globalAlpha = 1 - k; text(c, "z", x + 0.62 + k * 0.1, y + 0.45 - k * 0.25, 0.18, "#CFE3FF"); c.globalAlpha = 1;
  } else if (room.type === "vault") {
    for (let i = 0; i < 6; i++) blob(c, x + 0.3 + (i % 3) * 0.16 + (i > 2 ? 0.08 : 0), floor - 0.04 - (i > 2 ? 0.08 : 0), 0.06, 0.04, i % 2 ? "#FFD54A" : "#9FD7FF", 0.02);
    for (let i = 0; i < 5; i++) { const k = Math.sin(t * 3 + i * 1.7); if (k > 0.6) { c.fillStyle = "#FFFFFF"; c.fillRect(x + 0.15 + ((i * 0.37) % 0.7), y + 0.25 + ((i * 0.53) % 0.5), 0.05, 0.05); } }
  } else if (room.type === "barracks") {
    c.strokeStyle = INK; c.lineWidth = 0.03; c.fillStyle = "#E8735A";
    for (const fx of [0.16, 0.84]) { c.beginPath(); c.moveTo(x + fx, floor); c.lineTo(x + fx, y + 0.28); c.stroke(); c.beginPath(); c.moveTo(x + fx, y + 0.28); c.lineTo(x + fx + 0.14 * (fx < 0.5 ? 1 : -1) * (1 + Math.sin(t * 4) * 0.2), y + 0.35); c.lineTo(x + fx, y + 0.42); c.fill(); }
    blob(c, x + 0.5, floor - 0.1, 0.09, 0.09, "#FFF3D6", 0.025); blob(c, x + 0.5, floor - 0.1, 0.045, 0.045, "#E8735A", 0);
  }
}

/** One or two of the chamber's own ants, pottering to and fro on its floor. */
function residents(c: Ctx, state: GameState, room: Room, t: number): void {
  const kind = RESIDENT[room.type] ?? "worker";
  const n = state.ants[kind] > 0 || kind === "worker" ? Math.min(2, room.level) : 0;
  for (let i = 0; i < n; i++) {
    const k = Math.sin(t * 0.6 + room.id * 1.7 + i * 2.4);
    const walking = Math.abs(Math.cos(t * 0.6 + room.id * 1.7 + i * 2.4)) > 0.3;
    drawAnt(c, { kind, x: room.col + 0.5 + k * 0.28, y: room.row + 0.76 - (kind === "soldier" ? 0.02 : 0), ang: Math.cos(t * 0.6 + room.id * 1.7 + i * 2.4) > 0 ? 0 : Math.PI, size: 0.34, phase: t * 7 + i, moving: walking, carry: room.type === "store" });
  }
}

function drawRoom(c: Ctx, state: GameState, room: Room, t: number): void {
  const damaged = room.damagedUntil > state.activeMs;
  chamber(c, room.col, room.row, t, damaged, room.type);
  furnish(c, state, room, t);
  if (!damaged) residents(c, state, room, t);
  // A small badge for what the chamber is, and its level.
  c.save(); c.translate(room.col + 0.2, room.row + 0.2);
  blob(c, 0, 0, 0.15, 0.15, "#FFF3D6", 0.035);
  c.scale(0.24, 0.24); drawIcon(c, room.type, t); c.restore();
  for (let i = 0; i < room.level; i += 1) {
    const x = room.col + 0.5 + (i - (room.level - 1) / 2) * 0.12;
    blob(c, x, room.row + 0.08, 0.04, 0.04, "#FFD54A", 0.025);
  }
  if (damaged) {
    c.beginPath(); c.ellipse(room.col + 0.5, room.row + 0.48, 0.6, 0.5, 0, 0, Math.PI * 2);
    c.fillStyle = "rgba(40,28,20,0.58)"; c.fill();
    c.strokeStyle = "#FF5A5A"; c.lineWidth = 0.05; c.beginPath(); c.moveTo(room.col + 0.3, room.row + 0.25); c.lineTo(room.col + 0.5, room.row + 0.5); c.lineTo(room.col + 0.42, room.row + 0.62); c.lineTo(room.col + 0.65, room.row + 0.8); c.stroke();
  }
}

export function drawRooms(c: Ctx, state: GameState, view: View): void {
  const t = view.time;
  chamber(c, TUNNEL, QUEEN_ROW, t, false, "queen", 1.12);
  // The throne room: a cushion, jelly drops and a canopy of roots.
  const x = TUNNEL, y = QUEEN_ROW;
  blob(c, x + 0.5, y + 0.82, 0.42, 0.1, "#B45AC8", 0.04);
  for (let i = 0; i < 3; i++) blob(c, x + 0.15 + i * 0.35, y + 0.9 - (i === 1 ? 0.04 : 0), 0.045, 0.055, "#FF8FD0", 0.02);
  c.strokeStyle = "rgba(124,194,84,0.8)"; c.lineWidth = 0.035;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + 0.5 + s * 0.15, y - 0.02); c.quadraticCurveTo(x + 0.5 + s * 0.4, y + 0.15, x + 0.5 + s * 0.5, y + 0.4); c.stroke(); }
  for (const room of state.rooms) drawRoom(c, state, room, t);
}

export function drawQueen(c: Ctx, view: View): void {
  const t = view.time;
  drawAnt(c, { kind: "queen", x: TUNNEL + 0.46, y: QUEEN_ROW + 0.55, ang: -0.5 + Math.sin(t) * 0.05, size: 0.9, phase: t * 2, moving: false, carry: false });
  // A nurse fans her now and then.
  const k = Math.sin(t * 0.7);
  if (k > 0) drawAnt(c, { kind: "nurse", x: TUNNEL + 0.85, y: QUEEN_ROW + 0.78, ang: Math.PI, size: 0.34, phase: t * 9, moving: false, carry: false });
}
