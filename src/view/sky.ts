import { INK, type Ctx } from "./draw";
import { COLS, ROWS } from "./layout";

const CLOUDS: Array<[number, number, number, number]> = [
  [1.5, -1.0, 1, 0.12],
  [6.2, -0.55, 0.75, 0.08],
  [10, -1.1, 0.9, 0.1],
];

/** One day on the surface lasts this many seconds: morning, noon, a pink dusk and a starry night, then morning again. */
const DAY = 240;
const SKY_TOP = -1.5;
/** 0 at noon, 1 deep in the night. */
export const night = (t: number) => Math.max(0, Math.min(1, Math.cos(((t % DAY) / DAY) * Math.PI * 2) * -1.6 + 0.2));

/** Animated bits above the cached world: the day passing, the sun or the moon, clouds, butterflies, a ladybug and the crystal glow. */
export function drawSky2(c: Ctx, t: number): void {
  const k = night(t), sunA = ((t % DAY) / DAY) * Math.PI * 2;
  // The sun and the moon cross the sky in turn.
  const sx = COLS / 2 + Math.sin(sunA) * COLS * 0.42, sy = -0.55 - Math.cos(sunA) * 0.75;
  c.fillStyle = "#FFE27A"; c.globalAlpha = 1 - k; c.beginPath(); c.arc(sx, sy, 0.38, 0, Math.PI * 2); c.fill();
  c.globalAlpha = k; c.fillStyle = "#F4F1FF"; c.beginPath(); c.arc(COLS - sx, -0.55 + Math.cos(sunA) * 0.75, 0.3, 0, Math.PI * 2); c.fill();
  c.globalAlpha = 1;
  if (k > 0) {
    c.fillStyle = `rgba(20,22,60,${k * 0.62})`; c.fillRect(0, SKY_TOP, COLS, -SKY_TOP);
    c.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { c.globalAlpha = k * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i))); c.fillRect((i * 4.37) % COLS, SKY_TOP + ((i * 0.53) % 1.2), 0.05, 0.05); }
    c.globalAlpha = 1;
  }
  critters(c, t, k);
  for (const [x0, y, s, speed] of CLOUDS) {
    const x = ((x0 + t * speed + 3) % (COLS + 6)) - 3;
    c.fillStyle = "rgba(255,255,255,0.92)";
    c.beginPath();
    c.arc(x, y, 0.3 * s, 0, Math.PI * 2);
    c.arc(x + 0.35 * s, y - 0.13 * s, 0.34 * s, 0, Math.PI * 2);
    c.arc(x + 0.75 * s, y, 0.28 * s, 0, Math.PI * 2);
    c.rect(x, y - 0.02, 0.75 * s, 0.28 * s);
    c.fill();
  }
  const y = ROWS - 1;
  const a = 0.22 + Math.sin(t * 2) * 0.1;
  const g = c.createLinearGradient(0, y, 0, y + 1);
  g.addColorStop(0, "rgba(159,215,255,0)");
  g.addColorStop(1, `rgba(159,215,255,${a})`);
  c.fillStyle = g;
  c.fillRect(0, y, COLS, 1);
  c.lineWidth = 0.05;
  c.strokeStyle = INK;
  c.beginPath();
  c.moveTo(0, y);
  c.lineTo(COLS, y);
  c.stroke();
}

/** Two butterflies by day and fireflies by night over the grass, and a ladybug on its way along the edge. */
function critters(c: Ctx, t: number, k: number): void {
  for (let i = 0; i < 2; i++) {
    const x = ((t * (0.35 + i * 0.12) + i * 5) % (COLS + 2)) - 1, y = -0.5 - Math.abs(Math.sin(t * 1.7 + i * 2)) * 0.5, flap = Math.abs(Math.sin(t * 14 + i));
    c.globalAlpha = 1 - k; c.fillStyle = i ? "#FF8FD0" : "#FFC857";
    c.beginPath(); c.ellipse(x - 0.07, y, 0.09 * flap + 0.02, 0.07, 0.4, 0, Math.PI * 2); c.ellipse(x + 0.07, y, 0.09 * flap + 0.02, 0.07, -0.4, 0, Math.PI * 2); c.fill();
  }
  for (let i = 0; i < 6; i++) {
    c.globalAlpha = k * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7)); c.fillStyle = "#E8FF8A";
    c.beginPath(); c.arc(((i * 2.3 + Math.sin(t * 0.4 + i) * 1.2) % COLS + COLS) % COLS, -0.35 - ((i * 0.37) % 0.6) - Math.sin(t + i) * 0.12, 0.05, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  const lx = ((t * 0.25) % (COLS + 2)) - 1;
  c.fillStyle = "#E23B3B"; c.beginPath(); c.arc(lx, -0.08, 0.1, Math.PI, 0); c.fill();
  c.fillStyle = INK; c.beginPath(); c.arc(lx + 0.1, -0.06, 0.045, 0, Math.PI * 2); c.fill(); c.fillRect(lx - 0.005, -0.18, 0.01, 0.1);
}
