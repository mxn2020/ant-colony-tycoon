# Ant Colony Tycoon on CrazyGames

| | |
|---|---|
| Title | Ant Colony Tycoon |
| Build | `package/crazygames/ant-colony-tycoon-v5.1.zip`, made from `npm run build:cg` (`dist-cg`); `index.html` is at the top of the zip |
| Covers | `package/crazygames/cover-1920x1080.png`, `cover-800x1200.png`, `cover-800x800.png` |
| Preview videos | `package/crazygames/preview-landscape-1920x1080.mp4`, `preview-portrait-1080x1620.mp4`: 19.3 s with the game's own music and sound effects, no cursor. They open with the cover and show a busy colony hatching, building a chamber, a new ant unlocking, then a raid fought with the queen's call and a trap |
| Category | Idle / simulation, single player |
| Audience | Everyone (PEGI 3) |
| Orientation | Portrait on phones; computers and phones held sideways show the farm in the middle |
| Progress save | Choose **Data Module** in the submission form. Guests and accounts use the same save, and the colony keeps working while you are away. |
| Ads | None in this build |
| Network | Only the CrazyGames SDK and the game's own files. No analytics, no personal data. |
| Language | English |

**Description.** Raise an ant colony under a sunny meadow. Tap the soil to dig tunnels, hatch workers to gather food, diggers to tunnel deeper and soldiers to guard the queen, then unlock nurse ants, leafcutters, fire ants, bullet ants and winged scouts as the colony grows. Build nurseries, food stores, fungus farms, dormitories, barracks and a treasure vault, each a real chamber full of ants. When spiders, termite swarms, beetles, scorpions, wasps and the giant centipede raid the nest, watch the fight at the entrance, sound the queen's call and drop pebble traps. A forecast tells you before every raid whether your fighters will hold. Find treasures, finish daily quests and keep your streak.

**Controls.** Tap or click a soil cell to dig, hold to dig a whole line, drag to scroll. Buttons hatch ants and open Build, Queen, Book, Quests and Settings. Tap a number at the top to see what it means. Keys: 1 to 8 choose an ant, Space hatches, B builds, Q queen, E book, C queen's call, M mute.

**Credits.** An original game. Code, art, music and sounds were made for it; the art is drawn by code, and the music and sounds were synthesized for it (`tools/audio/render.py`).

## What the SDK is used for
`src/platform/cg.ts`: `init`, `loadingStart`/`loadingStop`, `gameplayStart`, the Data module for the save, and the site's mute setting. No ads are requested.

## Test address
`npm run deploy:test` builds the CrazyGames build into `dist-test` and puts it on ants-test.geenius.fun, hidden from search engines, with the whole package under /cg-package/. Upload only the zip. The live game (ants.geenius.fun, `npm run build` and `wrangler.jsonc`) is a different build and is not touched by this.
