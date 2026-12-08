# Ant Colony Tycoon

An idle ant-farm tycoon: dig, hatch, build, find treasures, survive raids. Canvas 2D, no runtime dependencies.

- `npm run dev` / `npm run build` (hub, `@geenius/shell`) / `npm run build:cg` (CrazyGames SDK only) / `npm run deploy:test` (the CrazyGames build and its package on ants-test.geenius.fun, hidden from search).
- The colony is a fixed-step simulation (`src/sim`); everything it does that the player should see or hear goes into `src/sim/events.ts`, which `src/view/react.ts` turns into pictures and `src/audio/tones.ts` into sound (the music is there too).
- The goals of every colony level are one list in `src/sim/meta.ts`, used both to raise the level and to show the next goal.
- The site layer is `src/platform` (hub shell, or the CrazyGames SDK with its Data module for the save). `?debug` exposes `window.game`.
- Numbers in `config/*.json`. Player-facing change notes in `docs/versions.md`; CrazyGames form texts in `docs/crazygames.md`; a picture per version in `docs/timeline/`.
