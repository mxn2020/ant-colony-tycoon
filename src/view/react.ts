import { react as sound } from "../audio/tones";
import { events } from "../sim/events";
import { fmt } from "../sim/format";
import { burst, confetti, floatText } from "./fx";
import { QUEEN_ROW, TUNNEL } from "./layout";
import type { View } from "./types";

/** Shows and plays what the colony did since the last frame, then forgets it. */
export function playEvents(view: View): void {
  for (const e of events.splice(0)) {
    sound(e);
    if (e.k === "dug" && e.food > 0) floatText(view, e.col + 0.5, e.row + 0.3, `+${fmt(e.food)}`);
    else if (e.k === "treasure") { burst(view, e.col + 0.5, e.row + 0.5, 14); confetti(view, e.col + 0.5, e.row + 0.5, 24); }
    else if (e.k === "built") { burst(view, e.col + 0.5, e.row + 0.5, 10); floatText(view, e.col + 0.5, e.row + 0.2, e.up ? "Level up!" : "Built!", "#7ED957"); }
    else if (e.k === "hatched") floatText(view, TUNNEL + 0.5, QUEEN_ROW + 0.2, e.type === "worker" ? "+1 worker" : e.type === "digger" ? "+1 digger" : "+1 soldier", "#FFFFFF");
    else if (e.k === "level") { banner(`Colony level ${e.level}!`, "good"); confetti(view, TUNNEL + 0.5, QUEEN_ROW, 40); }
    else if (e.k === "raid") banner("Raid!", "bad");
    else if (e.k === "won") banner("Raid driven off!", "good");
    else if (e.k === "quest") banner("Quest complete!", "good");
  }
}
/** A big word across the screen for the moments that matter. */
function banner(text: string, kind: string): void {
  const b = document.createElement("div"); b.className = `bigword ${kind}`; b.textContent = text;
  document.body.append(b); setTimeout(() => b.remove(), 1700);
}
