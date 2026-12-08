// Puts the CrazyGames package next to the test build, under /cg-package/, with a page of links. Runs as part of `npm run deploy:test`.
import { cpSync, readdirSync, statSync, writeFileSync } from "node:fs";

const from = new URL("../package/crazygames/", import.meta.url), to = new URL("../dist-test/cg-package/", import.meta.url);
cpSync(from, to, { recursive: true });
cpSync(new URL("../docs/crazygames.md", import.meta.url), new URL("crazygames.md", to));
const links = readdirSync(to).filter((f) => !f.startsWith(".") && f !== "index.html").map((f) => `<li><a href="${f}" download>${f}</a> (${Math.ceil(statSync(new URL(f, to)).size / 1024)} KB)</li>`);
writeFileSync(new URL("index.html", to), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Ant Colony Tycoon: CrazyGames package</title><h1>Ant Colony Tycoon: CrazyGames package</h1><ul>${links.join("")}</ul></html>\n`);
