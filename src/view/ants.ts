import { ANTS, config } from "../sim/config";
import type { AntType } from "../sim/types";
import { blob, INK, mix, type Ctx } from "./draw";

export type AntKind = AntType | "queen";

export interface AntPose {
  kind: AntKind;
  x: number;
  y: number;
  ang: number;
  size: number;
  phase: number;
  moving: boolean;
  carry: boolean;
}

const body = (k: AntKind): string => (k === "queen" ? config.palette.queen : ANTS[k].color);

export function drawAnt(c: Ctx, a: AntPose): void {
  c.save();
  c.translate(a.x, a.y + Math.sin(a.phase * 2) * 0.012);
  c.rotate(a.ang);
  if (Math.cos(a.ang) < -0.01) {
    c.scale(1, -1);
  }
  c.scale(a.size, a.size);
  const fill = body(a.kind);
  const q = a.kind === "queen";
  if (a.kind === "scout") wings(c, a.phase, a.moving);
  legs(c, a);
  blob(c, q ? -0.36 : -0.3, 0, q ? 0.32 : 0.22, q ? 0.24 : 0.18, fill, 0.075);
  blob(c, q ? -0.38 : -0.32, -0.04, 0.09, 0.05, "rgba(255,255,255,0.35)", 0, 0);
  if (a.kind === "bullet") for (const x of [-0.38, -0.28, -0.18]) { c.beginPath(); c.moveTo(x, -0.15); c.lineTo(x, 0.15); c.lineWidth = 0.025; c.strokeStyle = "#5A5470"; c.stroke(); }
  blob(c, -0.02, 0, 0.13, 0.11, mix(fill, "#000000", 0.12), 0.075);
  if (a.kind === "worker") {
    blob(c, -0.04, 0, 0.07, 0.06, "#9B6B3A", 0.04);
  }
  blob(c, 0.27, 0, 0.19, 0.18, fill, 0.075);
  eyes(c);
  accessory(c, a);
  c.restore();
}

function legs(c: Ctx, a: AntPose): void {
  const xs = [0.07, -0.02, -0.1];
  c.lineCap = "round";
  c.lineJoin = "round";
  c.strokeStyle = INK;
  c.lineWidth = 0.065;
  for (let i = 0; i < 3; i += 1) {
    for (const side of [-1, 1]) {
      const sw = Math.sin(a.phase * 2.4 + i * 2.1 + (side > 0 ? Math.PI : 0)) * (a.moving ? 1 : 0.15);
      const hx = xs[i] ?? 0;
      c.beginPath();
      c.moveTo(hx, side * 0.08);
      c.lineTo(hx + sw * 0.07 + (1 - i) * 0.07, side * 0.24);
      c.lineTo(hx + sw * 0.14 + (1 - i) * 0.16, side * 0.38);
      c.stroke();
    }
  }
  for (const side of [-1, 1]) {
    const w = Math.sin(a.phase * 1.5 + side) * 0.03;
    c.beginPath();
    c.moveTo(0.4, side * 0.08);
    c.quadraticCurveTo(0.55, side * (0.12 + w), 0.62, side * (0.24 + w));
    c.stroke();
    blob(c, 0.63, side * (0.25 + w), 0.035, 0.035, INK, 0);
  }
}

function eyes(c: Ctx): void {
  for (const side of [-1, 1]) {
    blob(c, 0.33, side * 0.085, 0.062, 0.062, "#FFFFFF", 0.03);
    blob(c, 0.345, side * 0.085, 0.032, 0.032, INK, 0);
    blob(c, 0.355, side * 0.075, 0.01, 0.01, "#FFFFFF", 0);
  }
}

function accessory(c: Ctx, a: AntPose): void {
  if (a.kind === "digger") {
    c.beginPath();
    c.arc(0.25, 0, 0.2, Math.PI * 0.5, Math.PI * 1.5);
    c.closePath();
    c.fillStyle = config.palette.food;
    c.fill();
    c.lineWidth = 0.06;
    c.strokeStyle = INK;
    c.stroke();
    blob(c, 0.2, 0, 0.04, 0.04, "#FFFFFF", 0.02);
  } else if (a.kind === "soldier") {
    c.beginPath();
    c.moveTo(-0.15, 0.27);
    c.lineTo(0.55, 0.3);
    c.lineWidth = 0.05;
    c.strokeStyle = INK;
    c.stroke();
    blob(c, 0.58, 0.3, 0.05, 0.035, "#D8D8E0", 0.03);
    blob(c, 0.0, -0.3, 0.17, 0.17, "#D8D8E0", 0.07);
    blob(c, 0.0, -0.3, 0.08, 0.08, "#D85A4A", 0.03);
  } else if (a.kind === "leafcutter" && a.carry) {
    // A leaf held high, bigger than the ant.
    c.save(); c.translate(0.45, -0.2); c.rotate(-0.5);
    c.beginPath(); c.ellipse(0, 0, 0.32, 0.17, 0, 0, Math.PI * 2); c.fillStyle = "#6FCB4A"; c.fill(); c.lineWidth = 0.05; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.moveTo(-0.3, 0); c.lineTo(0.3, 0); c.lineWidth = 0.03; c.strokeStyle = "#3C8A2E"; c.stroke(); c.restore();
  } else if (a.kind === "nurse") {
    // A little white cap with a pink cross.
    blob(c, 0.27, -0.17, 0.13, 0.07, "#FFFFFF", 0.04);
    c.fillStyle = "#FF8FD0"; c.fillRect(0.255, -0.2, 0.03, 0.07); c.fillRect(0.235, -0.18, 0.07, 0.03);
  } else if (a.kind === "fire") {
    // A flickering flame on the abdomen.
    const f = 0.8 + Math.sin(a.phase * 3) * 0.2;
    c.beginPath(); c.moveTo(-0.46, 0); c.quadraticCurveTo(-0.62, -0.1 * f, -0.7 * f, 0); c.quadraticCurveTo(-0.62, 0.1 * f, -0.46, 0);
    c.fillStyle = "#FFD54A"; c.fill(); c.lineWidth = 0.03; c.strokeStyle = "#FF5A1F"; c.stroke();
  } else if (a.kind === "bullet") {
    // Heavy jaws and a stinger.
    c.lineWidth = 0.06; c.strokeStyle = INK; c.lineCap = "round";
    for (const side of [-1, 1]) { c.beginPath(); c.moveTo(0.42, side * 0.06); c.quadraticCurveTo(0.6, side * 0.12, 0.6, side * 0.02); c.stroke(); }
    c.beginPath(); c.moveTo(-0.52, 0); c.lineTo(-0.66, 0); c.stroke();
  } else if (a.kind === "worker" && a.carry) {
    blob(c, 0.5, 0, 0.12, 0.12, config.palette.food, 0.06);
    blob(c, 0.47, -0.03, 0.035, 0.035, "#FFF3D6", 0);
  } else if (a.kind === "queen") {
    c.beginPath();
    c.moveTo(0.14, -0.1);
    c.lineTo(0.2, -0.02);
    c.lineTo(0.26, -0.1);
    c.lineTo(0.32, -0.02);
    c.lineTo(0.38, -0.1);
    c.lineTo(0.38, 0.1);
    c.lineTo(0.14, 0.1);
    c.closePath();
    c.fillStyle = config.palette.jelly;
    c.fill();
    c.lineWidth = 0.05;
    c.strokeStyle = INK;
    c.lineJoin = "round";
    c.stroke();
  }
}

/** Two pairs of glassy wings that buzz while the scout flies. */
function wings(c: Ctx, phase: number, moving: boolean): void {
  const beat = moving ? Math.sin(phase * 6) * 0.5 + 0.5 : 0.2;
  for (const side of [-1, 1]) {
    c.save(); c.rotate(side * (0.3 + beat * 0.5));
    c.beginPath(); c.ellipse(-0.25, side * 0.28, 0.32, 0.12, 0, 0, Math.PI * 2);
    c.fillStyle = "rgba(220,240,255,0.65)"; c.fill(); c.lineWidth = 0.03; c.strokeStyle = "#5C7FA0"; c.stroke(); c.restore();
  }
}
