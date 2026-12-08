import type { Enemy } from "../sim/types";
import type { Walk } from "./walk";

export interface Particle {
  kind: "dust" | "star" | "text" | "confetti";
  /** A floating word, or a confetti colour. */
  text?: string;
  color?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}

export interface View {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  world: HTMLCanvasElement;
  wctx: CanvasRenderingContext2D;
  dpr: number;
  w: number;
  h: number;
  cell: number;
  scroll: number;
  sig: number;
  walkSig: number;
  walk: Walk | null;
  prevDug: boolean[] | null;
  fx: Particle[];
  dead: WeakSet<Enemy>;
  last: number;
  time: number;
}
