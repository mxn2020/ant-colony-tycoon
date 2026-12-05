import { blip, unlock } from "../audio/tones";
import { openBuild, queueLine, toggleDig } from "../sim/actions";
import { at } from "../sim/query";
import type { GameState } from "../sim/types";
import { onClick, onKey } from "./inputActs";
import { scrollBy, type View } from "../view/scene";
import * as THREE from "three";

export function bindInput(state: GameState, view: View, onSave: () => void): void {
  const canvas = view.renderer.domElement;
  let drag = false;
  let moved = 0;
  let hold = 0;
  let held = false;
  let lastY = 0;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const pick = (event: PointerEvent): { col: number; row: number } | null => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(pointer, view.camera);
    const hits = ray.intersectObjects(view.cells, false);
    const hit = hits[0];
    if (!hit) {
      return null;
    }
    const index = view.cells.indexOf(hit.object as THREE.Mesh);
    const cell = state.cells[index];
    if (!cell) {
      return null;
    }
    return { col: cell.col, row: cell.row };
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
      scrollBy(view, -dy * 0.02);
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
    scrollBy(view, event.deltaY * 0.01);
  }, { passive: false });

  document.addEventListener("keydown", (event) => {
    onKey(state, event, onSave);
  });

  document.body.addEventListener("click", (event) => {
    const node = event.target;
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

