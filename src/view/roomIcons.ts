import type { RoomType } from "../sim/types";
import { blob, INK, line, rr, text, type Ctx } from "./draw";

/** Icons are drawn in a unit box centred on 0 (about -0.5..0.5). */
export function drawIcon(c: Ctx, type: RoomType, t: number): void {
  c.lineJoin = "round";
  if (type === "nursery") {
    egg(c, -0.24, 0.12, 0.17, "#FFF3D6", false);
    egg(c, 0.2, 0.14, 0.15, "#FFE6C4", false);
    egg(c, 0, -0.06, 0.21, "#FFFFFF", true);
  } else if (type === "store") {
    for (const [x, y, r] of [[-0.2, 0.2, 0.15], [0.05, 0.22, 0.15], [0.28, 0.2, 0.12], [-0.08, 0.02, 0.15], [0.16, 0.02, 0.14], [0.03, -0.17, 0.14]] as const) {
      blob(c, x, y, r, r * 0.9, "#FFD54A", 0.055);
    }
    blob(c, 0.07, -0.3, 0.07, 0.04, "#7ED957", 0.04, -0.6);
  } else if (type === "farm") {
    mushroom(c, -0.17, 0.05, 0.27, "#FF5A5A");
    mushroom(c, 0.2, 0.17, 0.2, "#FF8FD0");
  } else if (type === "dorm") {
    c.beginPath();
    rr(c, -0.38, 0, 0.76, 0.26, 0.07);
    c.fillStyle = "#8D6A45";
    c.fill();
    c.lineWidth = 0.06;
    c.strokeStyle = INK;
    c.stroke();
    blob(c, -0.22, -0.04, 0.15, 0.1, "#FFFFFF", 0.05);
    c.beginPath();
    rr(c, -0.08, -0.14, 0.46, 0.2, 0.08);
    c.fillStyle = "#6FA8FF";
    c.fill();
    c.stroke();
    text(c, "z", 0.14, -0.3 + Math.sin(t * 2) * 0.02, 0.26, "#FFFFFF");
  } else if (type === "barracks") {
    line(c, [-0.3, 0.38, 0.3, -0.4], 0.07, INK);
    blob(c, 0.3, -0.4, 0.06, 0.04, "#D8D8E0", 0.04, 0.9);
    blob(c, -0.02, 0.04, 0.3, 0.3, "#D85A4A", 0.07);
    blob(c, -0.02, 0.04, 0.14, 0.14, "#FFF3D6", 0.05);
  } else {
    c.beginPath();
    rr(c, -0.34, -0.02, 0.68, 0.38, 0.06);
    c.fillStyle = "#9B6B3A";
    c.fill();
    c.lineWidth = 0.06;
    c.strokeStyle = INK;
    c.stroke();
    c.beginPath();
    c.moveTo(-0.34, -0.02);
    c.quadraticCurveTo(0, -0.46, 0.34, -0.02);
    c.closePath();
    c.fillStyle = "#C98A4A";
    c.fill();
    c.stroke();
    line(c, [-0.34, 0.1, 0.34, 0.1], 0.05, "#FFD54A");
    blob(c, 0, 0.1, 0.07, 0.08, "#FFD54A", 0.04);
  }
}

function egg(c: Ctx, x: number, y: number, r: number, fill: string, cracked: boolean): void {
  blob(c, x, y, r * 0.8, r, fill, 0.055);
  blob(c, x - r * 0.25, y - r * 0.3, r * 0.14, r * 0.2, "rgba(255,255,255,0.7)", 0, 0.4);
  if (cracked) {
    line(c, [x - r * 0.6, y, x - r * 0.2, y - r * 0.25, x + r * 0.1, y + r * 0.1, x + r * 0.5, y - r * 0.15], 0.04, INK);
  }
}

function mushroom(c: Ctx, x: number, y: number, s: number, cap: string): void {
  c.beginPath();
  rr(c, x - s * 0.18, y, s * 0.36, s * 0.7, s * 0.12);
  c.fillStyle = "#FFF3D6";
  c.fill();
  c.lineWidth = 0.055;
  c.strokeStyle = INK;
  c.stroke();
  c.beginPath();
  c.ellipse(x, y, s * 0.62, s * 0.55, 0, Math.PI, Math.PI * 2);
  c.closePath();
  c.fillStyle = cap;
  c.fill();
  c.stroke();
  blob(c, x - s * 0.2, y - s * 0.22, s * 0.09, s * 0.09, "#FFFFFF", 0);
  blob(c, x + s * 0.2, y - s * 0.3, s * 0.07, s * 0.07, "#FFFFFF", 0);
}
