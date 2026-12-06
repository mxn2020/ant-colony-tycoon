import type { GameState } from "../sim/types";
import { drawEnemy, type EnemyKind } from "./enemies";
import type { Ctx } from "./draw";
import { QUEEN_ROW, TUNNEL } from "./layout";
import { burst } from "./fx";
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
  });
}
