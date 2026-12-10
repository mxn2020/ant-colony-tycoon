import { config } from "../sim/config";
import { blob, INK, rng, type Ctx } from "./draw";
import { COLS, SKY, TUNNEL } from "./layout";

const P = config.palette;

export function drawSky(c: Ctx): void {
  const g = c.createLinearGradient(0, -SKY, 0, 0.3);
  g.addColorStop(0, "#A6DDFF");
  g.addColorStop(0.7, P.sky);
  g.addColorStop(1, "#E4F7FF");
  c.fillStyle = g;
  c.fillRect(0, -SKY, COLS, SKY + 0.4);
  // far soft hills
  c.fillStyle = "rgba(168,229,138,0.7)";
  for (let i = 0; i < 4; i += 1) {
    c.beginPath();
    c.ellipse(1.2 + i * 3.6, 0.05, 2.6, 0.5 + (i % 2) * 0.15, 0, Math.PI, Math.PI * 2);
    c.fill();
  }
}

/** Grass strip with blades, flowers and the entrance hole (drawn after the soil row 0). */
export function drawGrass(c: Ctx): void {
  const r = rng(11, 3);
  c.fillStyle = "#4FB037";
  for (let i = 0; i < 110; i += 1) {
    const x = r() * COLS;
    const h = 0.1 + r() * 0.14;
    c.beginPath();
    c.moveTo(x - 0.035, 0.05);
    c.quadraticCurveTo(x, -h * 0.5, x + (r() - 0.5) * 0.12, -h);
    c.lineTo(x + 0.035, 0.05);
    c.fill();
  }
  c.beginPath();
  c.moveTo(0, -0.02);
  c.lineTo(COLS, -0.02);
  for (let x = COLS; x > 0; x -= 0.5) {
    c.quadraticCurveTo(x - 0.25, 0.78, x - 0.5, 0.52);
  }
  c.closePath();
  c.fillStyle = P.grass;
  c.fill();
  c.lineWidth = 0.07;
  c.lineJoin = "round";
  c.strokeStyle = INK;
  c.stroke();
  c.fillStyle = "rgba(255,255,255,0.28)";
  c.fillRect(0.04, 0.04, COLS - 0.08, 0.07);
  const colors = ["#FF8FD0", "#FFFFFF", "#FFD54A", "#FF8FD0"];
  for (let i = 0; i < 16; i += 1) {
    const x = 0.3 + r() * (COLS - 0.6);
    if (Math.abs(x - (TUNNEL + 0.5)) < 0.7) {
      continue;
    }
    flower(c, x, 0.12 + r() * 0.2, colors[i % colors.length] ?? "#fff");
  }
}

function flower(c: Ctx, x: number, y: number, color: string): void {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y + 0.14);
  c.lineWidth = 0.03;
  c.strokeStyle = "#3C8A2E";
  c.stroke();
  for (let k = 0; k < 5; k += 1) {
    const a = (k * Math.PI * 2) / 5;
    blob(c, x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, 0.045, 0.045, color, 0.025);
  }
  blob(c, x, y, 0.03, 0.03, P.food, 0.02);
}

export function drawEntrance(c: Ctx): void {
  const x = TUNNEL + 0.5;
  blob(c, x, 0.5, 0.52, 0.2, "#A87A4E", 0.07);
  blob(c, x, 0.52, 0.4, 0.14, "#2E1C10", 0);
}
