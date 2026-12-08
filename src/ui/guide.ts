import { SKY } from "../view/layout";
import type { View } from "../view/types";
import type { GameState } from "../sim/types";

/**
 * The ghost hand of the first minute: it taps the first cell to dig, then the Worker button, then Build.
 * It points at real things on the screen, so it follows the farm when it scrolls or the screen turns.
 */
const hand = document.createElement("div");
hand.className = "ghost"; hand.hidden = true; document.body.append(hand);

export function paintGuide(state: GameState, view: View, idleMs: number): void {
  const at = target(state, view);
  hand.hidden = !at || idleMs < 900 || state.panel !== "" || !!document.querySelector(".title");
  if (at && !hand.hidden) { hand.style.left = `${at.x}px`; hand.style.top = `${at.y}px`; }
}
function target(state: GameState, view: View): { x: number; y: number } | null {
  if (state.tutorial === 0) {
    const r = view.canvas.getBoundingClientRect();
    return { x: r.left + 7.5 * view.cell, y: r.top + (1.5 + SKY - view.scroll) * view.cell };
  }
  const sel = state.tutorial === 1 ? '[data-hatch="worker"]' : state.tutorial === 2 ? '[data-panel="build"]' : "";
  const b = sel ? document.querySelector(sel)?.getBoundingClientRect() : null;
  return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null;
}
