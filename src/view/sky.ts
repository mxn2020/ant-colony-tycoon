import { INK, type Ctx } from "./draw";
import { COLS, ROWS } from "./layout";

const CLOUDS: Array<[number, number, number, number]> = [
  [1.5, -1.0, 1, 0.12],
  [6.2, -0.55, 0.75, 0.08],
  [10, -1.1, 0.9, 0.1],
];

/** Animated bits above the cached world: drifting clouds and the crystal glow. */
export function drawSky2(c: Ctx, t: number): void {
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
