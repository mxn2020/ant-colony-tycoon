import type { GameState } from "../sim/types";
import { drawEnemy, type EnemyKind } from "./enemies";
import type { Ctx } from "./draw";
import { QUEEN_ROW, TUNNEL } from "./layout";
import { burst } from "./fx";
import { drawAnt } from "./ants";
import type { View } from "./types";

const MAX_SHOWN = 16;

function kindOf(name: string, flying: boolean, boss: boolean): EnemyKind {
  if (boss) {
    return "boss";
  }
  if (flying) {
    return "wasp";
  }
  return name.toLowerCase().includes("beetle") ? "beetle" : "spider";
}

/** Enemies enter at the surface, walk down the main tunnel; defeated ones puff into stars. */
export function drawRaid(c: Ctx, state: GameState, view: View): void {
  const raid = state.raid;
  if (!raid) {
    return;
  }
  const progress = Math.min(1, raid.elapsed / 30);
  const cx = TUNNEL + 0.5;
  const bottom = QUEEN_ROW - 0.2;
  const front = raid.enemies.findIndex((e) => e.hp > 0);
  raid.enemies.forEach((enemy, n) => {
    const pos = progress * (bottom + 3) - n * 0.55 - 2.2;
    const onGrass = pos < 0.15;
    const x = onGrass ? cx + Math.min(5, 0.15 - pos + 0.5) : cx;
    const y = onGrass ? 0.1 : Math.min(bottom, pos);
    if (enemy.hp <= 0) {
      if (!view.dead.has(enemy)) {
        view.dead.add(enemy);
        burst(view, x, y, 7);
      }
      return;
    }
    if (n >= MAX_SHOWN) {
      return;
    }
    const kind = kindOf(enemy.name, enemy.flying, enemy.boss);
    const size = kind === "boss" ? 0.95 : kind === "beetle" ? 0.62 : 0.55;
    drawEnemy(c, kind, x, y, onGrass ? Math.PI : Math.PI / 2, size, view.time + n);
    // The first raider meets the soldiers: they lunge at it and the sparks fly.
    if (n === front && state.soldiers > 0 && !raid.outcome) {
      for (let k = 0; k < Math.min(4, state.soldiers); k += 1) {
        const lunge = Math.max(0, Math.sin(view.time * 9 + k * 1.6)) * 0.22, side = k % 2 ? 1 : -1;
        drawAnt(c, { kind: "soldier", x: x + side * (0.45 - lunge), y: y + 0.12 * (k > 1 ? 1 : -1), ang: side > 0 ? Math.PI : 0, size: 0.66, phase: view.time * 9 + k, moving: true, carry: false });
      }
      if (Math.random() < 0.12) burst(view, x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.5) * 0.3, 3);
    }
  });
}
