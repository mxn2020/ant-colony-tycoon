import { storageCap } from "../sim/rules";
import type { GameState, Room } from "../sim/types";
import { drawAnt } from "./ants";
import { INK, rr, type Ctx } from "./draw";
import { QUEEN_ROW, TUNNEL } from "./layout";
import { drawIcon } from "./roomIcons";
import type { View } from "./types";

/** Each chamber has its own light: warm for food, soft pink for the brood, green for the fungus, red for the soldiers, gold for the vault. */
const LOOK: Record<string, [glow: string, inner: string, rim: string]> = {
  queen: ["216,120,255", "#F6D8FF", "#C58BEA"], nursery: ["255,170,200", "#FFF0F4", "#FFB8CF"], store: ["255,200,87", "#FFE9A8", "#FFC857"],
  farm: ["120,230,150", "#D8FFD8", "#6FCB7A"], dorm: ["130,180,255", "#E4F0FF", "#8FB8FF"], barracks: ["255,110,90", "#FFE0D8", "#E8735A"], vault: ["255,215,90", "#FFF6C8", "#E8B830"],
};
function chamber(c: Ctx, col: number, row: number, t: number, damaged: boolean, kind: string): void {
  const [glowRgb, inner, rim] = LOOK[kind] ?? LOOK.store!;
  const pulse = 0.5 + Math.sin(t * 2 + col) * 0.5;
  const cx = col + 0.5;
  const cy = row + 0.5;
  if (!damaged) {
    const glow = c.createRadialGradient(cx, cy, 0.2, cx, cy, 1.25);
    glow.addColorStop(0, `rgba(${glowRgb},${0.32 + pulse * 0.14})`);
    glow.addColorStop(1, `rgba(${glowRgb},0)`);
    c.fillStyle = glow;
    c.fillRect(col - 1, row - 1, 3, 3);
  }
  c.beginPath();
  rr(c, col + 0.05, row + 0.05, 0.9, 0.9, 0.3);
  const g = c.createRadialGradient(cx, cy - 0.1, 0.05, cx, cy, 0.62);
  g.addColorStop(0, inner);
  g.addColorStop(1, rim);
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 0.08;
  c.strokeStyle = INK;
  c.stroke();
}

/** What lies in a chamber right now: the store fills with the food, the nursery with eggs, the farm puffs spores, the vault glitters. */
function contents(c: Ctx, state: GameState, room: Room, t: number): void {
  const x = room.col, y = room.row;
  if (room.type === "store") {
    const fill = Math.min(1, state.food / Math.max(1, storageCap(state)));
    c.fillStyle = "#E8A93A"; c.beginPath(); c.ellipse(x + 0.5, y + 0.9, 0.38, 0.06 + fill * 0.32, 0, Math.PI, 0); c.fill();
  } else if (room.type === "nursery") {
    const eggs = Math.min(5, state.jobs.filter((j) => j.roomId === room.id).length);
    for (let i = 0; i < eggs; i++) { const ex = x + 0.25 + i * 0.13, ey = y + 0.8 + Math.sin(t * 6 + i) * 0.015; c.fillStyle = "#FFFFFF"; c.beginPath(); c.ellipse(ex, ey, 0.05, 0.07, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.02; c.stroke(); }
  } else if (room.type === "farm") {
    for (let i = 0; i < 4; i++) { const k = (t * 0.4 + i * 0.25) % 1; c.fillStyle = `rgba(200,255,200,${1 - k})`; c.beginPath(); c.arc(x + 0.25 + i * 0.17, y + 0.75 - k * 0.6, 0.03, 0, Math.PI * 2); c.fill(); }
  } else if (room.type === "vault") {
    for (let i = 0; i < 5; i++) { const k = Math.sin(t * 3 + i * 1.7); if (k > 0.6) { c.fillStyle = "#FFFFFF"; c.fillRect(x + 0.15 + ((i * 0.37) % 0.7), y + 0.2 + ((i * 0.53) % 0.6), 0.05, 0.05); } }
  } else if (room.type === "barracks") {
    c.strokeStyle = INK; c.lineWidth = 0.03; c.fillStyle = "#E8735A";
    for (const fx of [0.2, 0.8]) { c.beginPath(); c.moveTo(x + fx, y + 0.85); c.lineTo(x + fx, y + 0.25); c.stroke(); c.beginPath(); c.moveTo(x + fx, y + 0.25); c.lineTo(x + fx + 0.14 * (fx < 0.5 ? 1 : -1) * (1 + Math.sin(t * 4) * 0.2), y + 0.32); c.lineTo(x + fx, y + 0.4); c.fill(); }
  }
}

function drawRoom(c: Ctx, state: GameState, room: Room, t: number): void {
  const damaged = room.damagedUntil > state.activeMs;
  chamber(c, room.col, room.row, t, damaged, room.type);
  contents(c, state, room, t);
  c.save();
  c.translate(room.col + 0.5, room.row + 0.46);
  c.scale(0.74, 0.74);
  drawIcon(c, room.type, t);
  c.restore();
  for (let i = 0; i < room.level; i += 1) {
    const x = room.col + 0.5 + (i - (room.level - 1) / 2) * 0.14;
    c.beginPath();
    c.arc(x, room.row + 0.88, 0.05, 0, Math.PI * 2);
    c.fillStyle = "#FFF3D6";
    c.fill();
    c.lineWidth = 0.03;
    c.strokeStyle = INK;
    c.stroke();
  }
  if (damaged) {
    c.beginPath();
    rr(c, room.col + 0.05, room.row + 0.05, 0.9, 0.9, 0.3);
    c.fillStyle = "rgba(40,28,20,0.58)";
    c.fill();
  }
}

export function drawRooms(c: Ctx, state: GameState, view: View): void {
  chamber(c, TUNNEL, QUEEN_ROW, view.time, false, "queen");
  for (const room of state.rooms) {
    drawRoom(c, state, room, view.time);
  }
}

export function drawQueen(c: Ctx, view: View): void {
  const t = view.time;
  drawAnt(c, {
    kind: "queen",
    x: TUNNEL + 0.46,
    y: QUEEN_ROW + 0.52,
    ang: -0.5 + Math.sin(t) * 0.05,
    size: 0.78,
    phase: t * 2,
    moving: false,
    carry: false,
  });
}
