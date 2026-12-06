import { config } from "../sim/config";
import type { GameState, Room } from "../sim/types";
import { drawAnt } from "./ants";
import { INK, rr, type Ctx } from "./draw";
import { QUEEN_ROW, TUNNEL } from "./layout";
import { drawIcon } from "./roomIcons";
import type { View } from "./types";

function chamber(c: Ctx, col: number, row: number, t: number, damaged: boolean): void {
  const pulse = 0.5 + Math.sin(t * 2 + col) * 0.5;
  const cx = col + 0.5;
  const cy = row + 0.5;
  if (!damaged) {
    const glow = c.createRadialGradient(cx, cy, 0.2, cx, cy, 1.25);
    glow.addColorStop(0, `rgba(255,200,87,${0.3 + pulse * 0.12})`);
    glow.addColorStop(1, "rgba(255,200,87,0)");
    c.fillStyle = glow;
    c.fillRect(col - 1, row - 1, 3, 3);
  }
  c.beginPath();
  rr(c, col + 0.05, row + 0.05, 0.9, 0.9, 0.3);
  const g = c.createRadialGradient(cx, cy - 0.1, 0.05, cx, cy, 0.62);
  g.addColorStop(0, "#FFE9A8");
  g.addColorStop(1, config.palette.amber);
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 0.08;
  c.strokeStyle = INK;
  c.stroke();
}

function drawRoom(c: Ctx, state: GameState, room: Room, t: number): void {
  const damaged = room.damagedUntil > state.activeMs;
  chamber(c, room.col, room.row, t, damaged);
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
  chamber(c, TUNNEL, QUEEN_ROW, view.time, false);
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
