import type { Enemy } from "../sim/types";
import type { View } from "./types";

export function makeView(canvas: HTMLCanvasElement): View {
  const ctx = canvas.getContext("2d");
  const world = document.createElement("canvas");
  const wctx = world.getContext("2d");
  if (!ctx || !wctx) {
    throw new Error("Canvas 2D is not available");
  }
  return {
    canvas,
    ctx,
    world,
    wctx,
    dpr: 1,
    w: 0,
    h: 0,
    cell: 1,
    scroll: 0,
    sig: Number.NaN,
    walkSig: 0,
    walk: null,
    prevDug: null,
    fx: [],
    dead: new WeakSet<Enemy>(),
    last: performance.now() / 1000,
    time: 0,
  };
}
