import { react as sound } from "../audio/tones";
import { events } from "../sim/events";
import { fmt } from "../sim/format";
import { ANTS } from "../sim/config";
import { burst, confetti, floatText } from "./fx";
import { raidFx } from "./raidView";
import { QUEEN_ROW, TUNNEL } from "./layout";
import { RANCH_X, RANCH_Y } from "./ranch";
import type { View } from "./types";

/** Shows and plays what the colony did since the last frame, then forgets it. */
export function playEvents(view: View): void {
  for (const e of events.splice(0)) {
    sound(e);
    if (e.k === "dug" && e.food > 0) floatText(view, e.col + 0.5, e.row + 0.3, `+${fmt(e.food)}`);
    else if (e.k === "treasure") { burst(view, e.col + 0.5, e.row + 0.5, 14); confetti(view, e.col + 0.5, e.row + 0.5, 24); }
    else if (e.k === "built") { burst(view, e.col + 0.5, e.row + 0.5, 10); floatText(view, e.col + 0.5, e.row + 0.2, e.up ? "Level up!" : "Built!", "#7ED957"); }
    else if (e.k === "hatched") floatText(view, TUNNEL + 0.5, QUEEN_ROW + 0.2, `+1 ${ANTS[e.type].name}`, "#FFFFFF");
    else if (e.k === "unlock") { banner(`New ant: ${ANTS[e.type].name}!`, "good"); confetti(view, TUNNEL + 0.5, QUEEN_ROW, 30); }
    else if (e.k === "jelly") floatText(view, TUNNEL + 0.5, 1, `+${e.n} jelly`, "#FF8FD0");
    else if (e.k === "trap") raidFx.trapAt = view.time;
    else if (e.k === "call") raidFx.callAt = view.time;
    else if (e.k === "lost") banner("Raid lost!", "bad");
    else if (e.k === "level") { banner(`Colony level ${e.level}!`, "good"); confetti(view, TUNNEL + 0.5, QUEEN_ROW, 40); }
    else if (e.k === "raid") banner("Raid!", "bad");
    else if (e.k === "won") banner("Raid driven off!", "good");
    else if (e.k === "quest") banner("Quest complete!", "good");
    else if (e.k === "tripOut") floatText(view, TUNNEL + 1.2, 0.1, "Off foraging!", "#FFE58A");
    else if (e.k === "tripHome") banner("Foragers home!", "good");
    else if (e.k === "ranchOpen") { banner("Aphids moved in!", "good"); confetti(view, RANCH_X, RANCH_Y, 24); }
    else if (e.k === "dewFull") floatText(view, RANCH_X, RANCH_Y - 0.6, "Honeydew!", "#C8F59A");
    else if (e.k === "milk") { burst(view, RANCH_X, RANCH_Y, 12); if (e.jelly) confetti(view, RANCH_X, RANCH_Y, 18); floatText(view, RANCH_X, RANCH_Y - 0.5, `+${fmt(e.food)} food${e.jelly ? ` +${e.jelly} jelly` : ""}`, "#FFE58A"); }
    else if (e.k === "aphid") { burst(view, RANCH_X, RANCH_Y, 8); floatText(view, RANCH_X, RANCH_Y - 0.5, "+1 aphid", "#C8F59A"); }
    else if (e.k === "tripLoot") { burst(view, TUNNEL + 1.5, 0.4, 14); confetti(view, TUNNEL + 1.5, 0.4, 26); floatText(view, TUNNEL + 1.5, 0.1, `+${fmt(e.food)} food${e.jelly ? ` +${e.jelly} jelly` : ""}`, "#FFE58A"); }
  }
}
/** A big word across the screen for the moments that matter. */
function banner(text: string, kind: string): void {
  const b = document.createElement("div"); b.className = `bigword ${kind}`; b.textContent = text;
  document.body.append(b); setTimeout(() => b.remove(), 1700);
}
