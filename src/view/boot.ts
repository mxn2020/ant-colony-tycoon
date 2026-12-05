import * as THREE from "three";
import { config } from "../sim/config";
import type { View } from "./scene";

const hex = (value: string): number => Number.parseInt(value.slice(1), 16);

export function makeView(canvas: HTMLCanvasElement): View {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(hex(config.palette.sky));
  const camera = new THREE.OrthographicCamera(-6.4, 6.4, 4, -4, 0.1, 50);
  camera.position.set(0, -2, 10);
  camera.lookAt(0, -2, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(2, 4, 8);
  scene.add(sun);
  const cells: THREE.Mesh[] = [];
  const geo = new THREE.BoxGeometry(0.92, 0.92, 0.12);
  const cellCount = (config.soil.crystalRow + 1) * config.economy.cols;
  for (let i = 0; i < cellCount; i += 1) {
    const mat = new THREE.MeshLambertMaterial({ color: hex(config.palette.topsoil) });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = 0;
    scene.add(mesh);
    cells.push(mesh);
  }
  const actors = makeActors(scene);
  const rooms = new THREE.Group();
  scene.add(rooms);
  const focus = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 0.05),
    new THREE.MeshBasicMaterial({ color: hex(config.palette.amber), wireframe: true }),
  );
  focus.visible = false;
  scene.add(focus);
  return { renderer, scene, camera, scroll: 2, cells, actors, rooms, focus };
}

function makeActors(scene: THREE.Scene): THREE.Group[] {
  const actors: THREE.Group[] = [];
  const colors = [config.palette.worker, config.palette.digger, config.palette.soldier, config.palette.enemy];
  const counts = [24, 8, 8, 16];
  for (let band = 0; band < counts.length; band += 1) {
    const count = counts[band] ?? 0;
    const color = colors[band] ?? config.palette.worker;
    for (let n = 0; n < count; n += 1) {
      actors.push(actor(hex(color), band === 3 ? 0.34 : 0.22));
    }
  }
  for (const actorMesh of actors) {
    actorMesh.visible = false;
    scene.add(actorMesh);
  }
  return actors;
}

function actor(color: number, size: number): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(size, size * 0.55, 0.08),
    new THREE.MeshLambertMaterial({ color }),
  );
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(size * 0.35, 8, 8),
    new THREE.MeshLambertMaterial({ color: 0x3f2a1a }),
  );
  head.position.x = size * 0.55;
  group.add(body);
  group.add(head);
  return group;
}
