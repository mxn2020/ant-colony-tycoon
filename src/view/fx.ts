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

/** A word that floats up from a cell and fades: "+15", a treasure's name. */
export function floatText(view: View, x: number, y: number, text: string, color = "#FFD54A"): void {
  if (view.fx.length < MAX) view.fx.push({ kind: "text", x, y, vx: 0, vy: -0.9, age: 0, life: 1.3, size: 0.42, text, color });
}
/** Paper bits in the colony's colours. */
export function confetti(view: View, x: number, y: number, n: number): void {
  const colors = ["#FFD54A", "#FF8FD0", "#7ED957", "#9FD7FF", "#FF7A3D"];
  for (let i = 0; i < n && view.fx.length < MAX; i += 1) {
    const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 2.2;
    view.fx.push({ kind: "confetti", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, age: 0, life: 1.4, size: 0.08, color: colors[i % colors.length] });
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
    if (p.kind === "confetti") p.vy += 4 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const k = 1 - p.age / p.life;
    c.globalAlpha = Math.min(1, k * 1.5);
    if (p.kind === "text") {
      c.font = `900 ${p.size}px ui-rounded, system-ui, sans-serif`; c.textAlign = "center"; c.lineWidth = p.size * 0.2; c.lineJoin = "round";
      c.strokeStyle = "#3F2A1A"; c.strokeText(p.text ?? "", p.x, p.y); c.fillStyle = p.color ?? "#FFD54A"; c.fillText(p.text ?? "", p.x, p.y);
    } else if (p.kind === "confetti") {
      c.save(); c.translate(p.x, p.y); c.rotate(p.age * 9 + p.x); c.fillStyle = p.color ?? "#FFD54A"; c.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); c.restore();
    } else if (p.kind === "dust") {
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
