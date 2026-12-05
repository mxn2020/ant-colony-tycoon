import * as THREE from "three";
import { config } from "../sim/config";
import type { GameState } from "../sim/types";

export interface View {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  scroll: number;
  cells: THREE.Mesh[];
  actors: THREE.Group[];
  rooms: THREE.Group;
  focus: THREE.Mesh;
}

const hex = (value: string): number => Number.parseInt(value.slice(1), 16);

export function resize(view: View): void {
  const canvas = view.renderer.domElement;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width < 1 || height < 1) {
    return;
  }
  view.renderer.setSize(width, height, false);
  const halfW = 6.4;
  const halfH = halfW / (width / height);
  view.camera.left = -halfW;
  view.camera.right = halfW;
  view.camera.top = halfH;
  view.camera.bottom = -halfH;
  view.camera.updateProjectionMatrix();
}

export function paintWorld(state: GameState, view: View): void {
  for (let i = 0; i < state.cells.length; i += 1) {
    const cell = state.cells[i];
    const mesh = view.cells[i];
    if (!cell || !mesh) {
      continue;
    }
    mesh.position.set(cell.col - 5.5, -cell.row, 0);
    const mat = mesh.material as THREE.MeshLambertMaterial;
    mat.color.setHex(cellColor(cell.layer, cell.kind, cell.dug, cell.queued));
  }
  placeActors(state, view);
  placeRooms(state, view);
  placeFocus(state, view);
  view.camera.position.y = -view.scroll;
  view.camera.lookAt(0, -view.scroll, 0);
  view.renderer.render(view.scene, view.camera);
}

function cellColor(layer: string, kind: string, dug: boolean, queued: boolean): number {
  const p = config.palette;
  if (queued) {
    return hex(p.queued);
  }
  if (kind === "crystal") {
    return hex(p.crystal);
  }
  if (kind === "grass" || layer === "surface") {
    return hex(p.grass);
  }
  if (kind === "rock" && !dug) {
    return hex(p.rock);
  }
  if (kind === "treasure" && !dug) {
    return hex(p.amber);
  }
  if (layer === "clay") {
    return hex(dug ? p.clayDug : p.clay);
  }
  if (layer === "roots") {
    return hex(dug ? p.rootsDug : p.roots);
  }
  return hex(dug ? p.topsoilDug : p.topsoil);
}

function placeActors(state: GameState, view: View): void {
  hideFrom(view, 0);
  placeBand(view, 0, Math.min(state.workers, 24), state.nowMs, 0.2);
  placeBand(view, 24, Math.min(state.diggers, 8), state.nowMs, -0.2);
  placeBand(view, 32, Math.min(state.soldiers, 8), state.nowMs, 0);
  const enemies = state.raid ? state.raid.enemies.filter((enemy) => enemy.hp > 0).length : 0;
  placeEnemies(state, view, 40, Math.min(enemies, 16));
}

function hideFrom(view: View, start: number): void {
  for (let i = start; i < view.actors.length; i += 1) {
    const mesh = view.actors[i];
    if (mesh) {
      mesh.visible = false;
    }
  }
}

function placeBand(view: View, start: number, count: number, now: number, xOff: number): number {
  const tunnel = config.economy.tunnelCol - 5.5 + xOff;
  for (let n = 0; n < count; n += 1) {
    const mesh = view.actors[start + n];
    if (!mesh) {
      continue;
    }
    mesh.visible = true;
    const phase = (now / 1000 + n * 0.4) % 4;
    const depth = (phase / 4) * 7;
    const goingDown = phase < 2;
    mesh.position.set(tunnel, -depth, 0.3);
    const dy = goingDown ? -1 : 1;
    mesh.rotation.z = Math.atan2(dy, 0);
  }
  return start + count;
}

function placeEnemies(state: GameState, view: View, start: number, count: number): number {
  const tunnel = config.economy.tunnelCol - 5.5;
  const progress = state.raid ? Math.min(1, state.raid.elapsed / 30) : 0;
  for (let n = 0; n < count; n += 1) {
    const mesh = view.actors[start + n];
    if (!mesh) {
      continue;
    }
    mesh.visible = true;
    mesh.position.set(tunnel + 0.35, -progress * 8 - n * 0.4, 0.35);
    mesh.rotation.z = Math.atan2(-1, 0);
  }
  return start + count;
}

function placeRooms(state: GameState, view: View): void {
  view.rooms.clear();
  for (const room of state.rooms) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.55, 0.2),
      new THREE.MeshLambertMaterial({ color: hex(config.palette.amber) }),
    );
    mesh.position.set(room.col - 5.5, -room.row, 0.2);
    view.rooms.add(mesh);
  }
}

function placeFocus(state: GameState, view: View): void {
  if (state.tutorial !== 0) {
    view.focus.visible = false;
    return;
  }
  view.focus.visible = true;
  view.focus.position.set(7 - 5.5, -1, 0.25);
}

export function scrollBy(view: View, delta: number): void {
  view.scroll = Math.max(0, Math.min(config.economy.rows, view.scroll + delta));
}
