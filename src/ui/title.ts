/** The title: the name over the farm, and one button that starts the sound and the colony. */
export function titleScreen(play: () => void): void {
  const box = document.createElement("div");
  box.className = "title";
  box.innerHTML = `<h1><span>Ant</span> <span>Colony</span> <em>Tycoon</em></h1><p>Dig tunnels. Raise a colony. Defend the queen.</p><button type="button" class="go">Play</button>`;
  document.body.append(box);
  box.querySelector("button")!.addEventListener("click", () => { box.remove(); play(); });
}
