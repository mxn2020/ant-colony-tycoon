import { SKY } from "../view/layout";
import type { View } from "../view/types";
import type { GameState } from "../sim/types";
import { freeSideCell } from "../sim/query";

/**
 * The ghost hand of the first minutes: it taps the first cell to dig, the Worker button, the new side tunnel (to build
 * there), then the Soldier button.
 * It points at real things on the screen, so it follows the farm when it scrolls or the screen turns.
 */
const hand = document.createElement("div");
hand.className = "ghost"; hand.hidden = true; document.body.append(hand);

export function paintGuide(state: GameState, view: View, idleMs: number): void {
  const at = target(state, view);
  hand.hidden = !at || idleMs < 900 || state.panel !== "" || !!document.querySelector(".intro");
  if (at && !hand.hidden) { hand.style.left = `${at.x}px`; hand.style.top = `${at.y}px`; }
}
function target(state: GameState, view: View): { x: number; y: number } | null {
  const onFarm = (col: number, row: number) => {
    const r = view.canvas.getBoundingClientRect();
    return { x: r.left + (col + 0.5) * view.cell, y: r.top + (row + 0.5 + SKY - view.scroll) * view.cell };
  };
  if (state.tutorial === 0) return onFarm(7, 1);
  if (state.tutorial === 2) { const cell = freeSideCell(state); return cell ? onFarm(cell.col, cell.row) : null; }
  const sel = state.tutorial === 1 ? '[data-hatch="worker"]' : state.tutorial === 3 ? '[data-hatch="soldier"]' : "";
  const b = sel ? document.querySelector(sel)?.getBoundingClientRect() : null;
  return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null;
}
