import { ANT_TYPES, type EnemyKind, type RoomType } from "../sim/types";
import { drawAnt } from "../view/ants";
import { drawEnemy } from "../view/enemies";
import { drawIcon } from "../view/roomIcons";
import type { Ctx } from "../view/draw";

/**
 * Icons for the buttons and panels, drawn once at start by the same code that draws the colony, so an ant in a panel looks
 * exactly like the ant in the tunnels. Each becomes a CSS class (.ant-worker, .foe-wasp, .room-farm) with its picture.
 */
export function mountIcons(): void {
  const rules: string[] = [];
  const paint = (cls: string, draw: (c: Ctx) => void) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 96;
    const c = cv.getContext("2d");
    if (!c) return;
    c.setTransform(96, 0, 0, 96, 48, 48);
    draw(c);
    rules.push(`.${cls}{background-image:url(${cv.toDataURL()})}`);
  };
  paint("ant-queen", (c) => drawAnt(c, { kind: "queen", x: 0.05, y: 0, ang: -Math.PI / 4, size: 0.55, phase: 1, moving: false, carry: false }));
  for (const kind of ANT_TYPES) paint(`ant-${kind}`, (c) => drawAnt(c, { kind, x: 0, y: 0, ang: -Math.PI / 4, size: 0.62, phase: 1, moving: false, carry: kind === "leafcutter" }));
  const foes: EnemyKind[] = ["spider", "termite", "beetle", "scorpion", "wasp", "boss"];
  for (const kind of foes) paint(`foe-${kind}`, (c) => drawEnemy(c, kind, kind === "boss" ? 0.3 : 0, 0, -Math.PI / 4, kind === "boss" ? 0.5 : 0.7, 1));
  const rooms: RoomType[] = ["nursery", "store", "farm", "dorm", "barracks", "vault"];
  for (const kind of rooms) paint(`room-${kind}`, (c) => { c.scale(0.9, 0.9); drawIcon(c, kind, 0); });
  const style = document.createElement("style");
  style.textContent = rules.join("\n");
  document.head.append(style);
}
