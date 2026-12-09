import { blip, unlock } from "../audio/tones";
import { openBuild, queueLine, toggleDig } from "../sim/actions";
import { at } from "../sim/query";
import type { GameState } from "../sim/types";
import { onClick, onKey } from "./inputActs";
import { screenToGrid, screenToWorld } from "../view/layout";
import { ranchHit } from "../view/ranch";
import { milk, ranchFull } from "../sim/ranch";
import { scrollBy, type View } from "../view/scene";

export function bindInput(state: GameState, view: View, onSave: () => void): void {
  const canvas = view.canvas;
  let drag = false;
  let moved = 0;
  let hold = 0;
  let held = false;
  let lastY = 0;

  const pick = (event: PointerEvent): { col: number; row: number } | null => {
    const rect = canvas.getBoundingClientRect();
    return screenToGrid(view, event.clientX - rect.left, event.clientY - rect.top);
  };

  canvas.addEventListener("pointerdown", (event) => {
    unlock(state);
    drag = true;
    moved = 0;
    lastY = event.clientY;
    held = false;
    hold = window.setTimeout(() => {
      held = true;
      const spot = pick(event);
      const cell = spot ? at(state, spot.col, spot.row) : null;
      if (cell) {
        queueLine(state, cell);
        blip(state, 180);
      }
    }, 500);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!drag) {
      return;
    }
    const dy = event.clientY - lastY;
    lastY = event.clientY;
    moved += Math.abs(dy);
    if (moved > 12) {
      window.clearTimeout(hold);
      scrollBy(view, -dy / view.cell);
    }
  });

  const end = (event: PointerEvent): void => {
    window.clearTimeout(hold);
    if (!drag) {
      return;
    }
    drag = false;
    if (held || moved > 12) {
      held = false;
      return;
    }
    // The aphids on the surface: a full herd is milked at a tap, otherwise the ranch opens.
    const rect = canvas.getBoundingClientRect(), point = screenToWorld(view, event.clientX - rect.left, event.clientY - rect.top);
    if (point && state.aphids > 0 && ranchHit(point.x, point.y)) {
      if (ranchFull(state)) milk(state); else state.panel = "ranch";
      blip(state, 260);
      onSave();
      return;
    }
    const spot = pick(event);
    if (!spot) {
      return;
    }
    const cell = at(state, spot.col, spot.row);
    if (!cell) {
      return;
    }
    if (!cell.dug || state.digMode) {
      toggleDig(state, cell);
      blip(state, 220);
      return;
    }
    openBuild(state, cell.col, cell.row);
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointerleave", () => {
    drag = false;
    window.clearTimeout(hold);
  });

  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    scrollBy(view, event.deltaY / view.cell);
  }, { passive: false });

  document.addEventListener("keydown", (event) => {
    onKey(state, event, onSave);
  });

  document.body.addEventListener("click", (event) => {
    // A tap on a button's label or cost counts for the button: the data lives on the button itself.
    const hit = event.target instanceof Element ? event.target.closest("button, [data-hatch], [data-panel], [data-build], [data-queen]") : null;
    const node = hit ?? event.target;
    if (!(node instanceof HTMLElement)) {
      return;
    }
    onClick(state, node, onSave);
  });

  document.body.addEventListener("input", (event) => {
    const node = event.target;
    if (!(node instanceof HTMLInputElement)) {
      return;
    }
    if (node.dataset.music !== undefined) {
      state.music = Number(node.value);
    }
    if (node.dataset.sfx !== undefined) {
      state.sfx = Number(node.value);
    }
  });
}

