import type { Ctx } from "./draw";
import { star } from "./draw";
import type { View } from "./types";

const MAX = 120;

export function dust(view: View, col: number, row: number): void {
  for (let i = 0; i < 9 && view.fx.length < MAX; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    view.fx.push({ kind: "dust", x: col + 0.5, y: row + 0.5, vx: Math.cos(a) * 0.6, vy: Math.sin(a) * 0.5 - 0.3, age: 0, life: 0.7, size: 0.1 });
  }
}

export function burst(view: View, x: number, y: number, n: number): void {
  for (let i = 0; i < n && view.fx.length < MAX; i += 1) {
    const a = (i / n) * Math.PI * 2;
    view.fx.push({ kind: "star", x, y, vx: Math.cos(a) * 1.1, vy: Math.sin(a) * 1.1 - 0.5, age: 0, life: 0.9, size: 0.09 });
  }
}

export function drawFx(c: Ctx, view: View, dt: number): void {
  let w = 0;
  for (const p of view.fx) {
    p.age += dt;
    if (p.age >= p.life) {
      continue;
    }
    view.fx[w] = p;
    w += 1;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const k = 1 - p.age / p.life;
    c.globalAlpha = Math.min(1, k * 1.5);
    if (p.kind === "dust") {
      c.fillStyle = "#E8D2A8";
      c.beginPath();
      c.arc(p.x, p.y, p.size * (1 + (1 - k) * 2.2), 0, Math.PI * 2);
      c.fill();
    } else {
      star(c, p.x, p.y, p.size * (0.7 + k), "#FFD54A");
    }
  }
  view.fx.length = w;
  c.globalAlpha = 1;
}
