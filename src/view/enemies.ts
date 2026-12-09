import type { EnemyKind } from "../sim/types";
import { blob, INK, line, type Ctx } from "./draw";

export type { EnemyKind };

export function drawEnemy(c: Ctx, kind: EnemyKind, x: number, y: number, ang: number, size: number, t: number): void {
  c.save();
  c.translate(x, y + (kind === "wasp" ? Math.sin(t * 6) * 0.06 : Math.sin(t * 8) * 0.012));
  c.rotate(ang);
  if (Math.cos(ang) < -0.01) {
    c.scale(1, -1);
  }
  c.scale(size, size);
  if (kind === "spider") {
    spider(c, t);
  } else if (kind === "beetle") {
    beetle(c, t);
  } else if (kind === "wasp") {
    wasp(c, t);
  } else if (kind === "termite") {
    termite(c, t);
  } else if (kind === "scorpion") {
    scorpion(c, t);
  } else {
    centipede(c, t);
  }
  c.restore();
}

function eyes(c: Ctx, x: number, r: number, color: string): void {
  for (const s of [-1, 1]) {
    blob(c, x, s * r, r * 0.75, r * 0.75, color, 0.03);
    blob(c, x + r * 0.2, s * r, r * 0.3, r * 0.3, INK, 0);
  }
}

function spider(c: Ctx, t: number): void {
  for (let i = 0; i < 4; i += 1) {
    for (const s of [-1, 1]) {
      const w = Math.sin(t * 9 + i * 1.6 + (s > 0 ? 3 : 0)) * 0.06;
      const x = 0.12 - i * 0.1;
      line(c, [x, s * 0.1, x + 0.12 + w, s * 0.34, x + 0.02 + w * 2, s * 0.52], 0.08, INK);
    }
  }
  blob(c, -0.18, 0, 0.26, 0.22, "#6A4A78", 0.075);
  blob(c, -0.24, -0.06, 0.08, 0.05, "rgba(255,255,255,0.3)", 0);
  blob(c, 0.14, 0, 0.17, 0.15, "#7B5A8A", 0.075);
  eyes(c, 0.22, 0.06, "#FF5A5A");
}

function beetle(c: Ctx, t: number): void {
  for (let i = 0; i < 3; i += 1) {
    for (const s of [-1, 1]) {
      const w = Math.sin(t * 6 + i * 2 + (s > 0 ? 3 : 0)) * 0.05;
      line(c, [0.1 - i * 0.14, s * 0.15, 0.14 - i * 0.14 + w, s * 0.4], 0.08, INK);
    }
  }
  blob(c, -0.05, 0, 0.36, 0.28, "#5C6B3A", 0.08);
  blob(c, -0.1, -0.1, 0.18, 0.06, "rgba(255,255,255,0.28)", 0, 0.2);
  line(c, [-0.38, 0, 0.24, 0], 0.045, INK);
  blob(c, 0.34, 0, 0.15, 0.14, "#4A5530", 0.07);
  line(c, [0.42, -0.06, 0.55, -0.17], 0.06, INK);
  line(c, [0.42, 0.06, 0.55, 0.17], 0.06, INK);
  eyes(c, 0.4, 0.06, "#FFD54A");
}

function wasp(c: Ctx, t: number): void {
  const flap = 0.5 + Math.abs(Math.sin(t * 28)) * 0.5;
  for (const s of [-1, 1]) {
    blob(c, -0.02, s * 0.2, 0.2, 0.12 * flap, "rgba(235,248,255,0.8)", 0.04, s * 0.4);
  }
  blob(c, -0.28, 0, 0.26, 0.17, "#FFD54A", 0.075);
  for (const x of [-0.36, -0.24, -0.12]) {
    line(c, [x, -0.14, x, 0.14], 0.07, INK);
  }
  c.beginPath();
  c.moveTo(-0.52, 0);
  c.lineTo(-0.66, 0.03);
  c.lineTo(-0.52, 0.06);
  c.fillStyle = INK;
  c.fill();
  blob(c, 0.02, 0, 0.13, 0.12, "#6B4A1E", 0.07);
  blob(c, 0.22, 0, 0.14, 0.13, "#FFD54A", 0.07);
  eyes(c, 0.27, 0.06, "#FF5A5A");
}

function centipede(c: Ctx, t: number): void {
  for (let i = 7; i >= 0; i -= 1) {
    const x = -i * 0.2;
    for (const s of [-1, 1]) {
      const w = Math.sin(t * 8 + i * 0.9 + (s > 0 ? 3 : 0)) * 0.05;
      line(c, [x, s * 0.1, x + w, s * 0.3], 0.07, INK);
    }
    blob(c, x - 0.05, 0, 0.14, 0.14, i % 2 === 0 ? "#E08A2E" : "#C9701F", 0.07);
  }
  blob(c, 0.14, 0, 0.17, 0.16, "#D84A3A", 0.075);
  line(c, [0.26, -0.07, 0.42, -0.16], 0.05, INK);
  line(c, [0.26, 0.07, 0.42, 0.16], 0.05, INK);
  eyes(c, 0.2, 0.06, "#FFFFFF");
}

/** A pale termite with a big brown head: small, and never alone. */
function termite(c: Ctx, t: number): void {
  for (let i = 0; i < 3; i += 1) {
    for (const s of [-1, 1]) {
      const w = Math.sin(t * 12 + i * 2 + (s > 0 ? 3 : 0)) * 0.05;
      line(c, [0.05 - i * 0.12, s * 0.1, 0.1 - i * 0.12 + w, s * 0.3], 0.07, INK);
    }
  }
  blob(c, -0.22, 0, 0.24, 0.16, "#F3E3C3", 0.07);
  for (const x of [-0.32, -0.2]) line(c, [x, -0.12, x, 0.12], 0.03, "#CDB48A");
  blob(c, 0.02, 0, 0.1, 0.09, "#E8D2A8", 0.06);
  blob(c, 0.22, 0, 0.17, 0.15, "#B8743A", 0.07);
  line(c, [0.36, -0.05, 0.5, -0.1], 0.05, INK);
  line(c, [0.36, 0.05, 0.5, 0.1], 0.05, INK);
}

/** A scorpion: armored plates, two pincers and a tail curled over its back with a glowing sting. */
function scorpion(c: Ctx, t: number): void {
  for (let i = 0; i < 4; i += 1) {
    for (const s of [-1, 1]) {
      const w = Math.sin(t * 8 + i * 1.5 + (s > 0 ? 3 : 0)) * 0.05;
      line(c, [0.1 - i * 0.12, s * 0.14, 0.15 - i * 0.12 + w, s * 0.38], 0.07, INK);
    }
  }
  for (const s of [-1, 1]) {
    const snap = Math.max(0, Math.sin(t * 5 + s)) * 0.06;
    line(c, [0.25, s * 0.12, 0.5, s * 0.3], 0.08, INK);
    blob(c, 0.6, s * (0.3 - snap), 0.12, 0.08, "#8A3A2A", 0.06, s * 0.4);
  }
  const sway = Math.sin(t * 3) * 0.08;
  c.beginPath(); c.moveTo(-0.3, 0); c.quadraticCurveTo(-0.75, -0.05, -0.55 + sway, 0.38);
  c.lineWidth = 0.14; c.strokeStyle = INK; c.lineCap = "round"; c.stroke();
  c.lineWidth = 0.08; c.strokeStyle = "#A8452F"; c.stroke();
  blob(c, -0.5 + sway, 0.42, 0.07, 0.07, "#FFD54A", 0.04);
  blob(c, -0.05, 0, 0.34, 0.22, "#A8452F", 0.08);
  for (const x of [-0.2, -0.05, 0.1]) line(c, [x, -0.18, x, 0.18], 0.035, "#6E2A1C");
  blob(c, 0.27, 0, 0.13, 0.12, "#8A3A2A", 0.07);
  eyes(c, 0.31, 0.05, "#FFD54A");
}
