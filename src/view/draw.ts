export const INK = "#3F2A1A";
export type Ctx = CanvasRenderingContext2D;
type PathLike = Path2D | CanvasRenderingContext2D;

export function rr(c: PathLike, x: number, y: number, w: number, h: number, r: number): void {
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function rng(a: number, b: number): () => number {
  let s = (Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263)) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mix(a: string, b: string, t: number): string {
  const p = (s: string, i: number): number => Number.parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  const ch = (i: number): number => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t);
  return `rgb(${ch(0)},${ch(1)},${ch(2)})`;
}

export function blob(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, lw = 0.06, rot = 0): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.lineWidth = lw;
    c.strokeStyle = INK;
    c.stroke();
  }
}

export function line(c: Ctx, pts: number[], w: number, color: string): void {
  c.beginPath();
  c.moveTo(pts[0] ?? 0, pts[1] ?? 0);
  for (let i = 2; i + 1 < pts.length; i += 2) {
    c.lineTo(pts[i] ?? 0, pts[i + 1] ?? 0);
  }
  c.lineWidth = w;
  c.strokeStyle = color;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
}

export function text(c: Ctx, s: string, x: number, y: number, size: number, fill: string): void {
  c.save();
  c.scale(0.01, 0.01);
  c.font = `800 ${size * 100}px system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = size * 22;
  c.strokeStyle = INK;
  c.strokeText(s, x * 100, y * 100);
  c.fillStyle = fill;
  c.fillText(s, x * 100, y * 100);
  c.restore();
}

export function star(c: Ctx, x: number, y: number, r: number, fill: string): void {
  c.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = r * 0.28;
  c.lineJoin = "round";
  c.strokeStyle = INK;
  c.stroke();
}
