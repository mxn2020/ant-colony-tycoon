import { defineConfig, type Plugin } from "vite";
import { fileURLToPath } from "node:url";

// BUILD_TARGET=hub (default) or cg picks the platform (src/platform); the other one is never bundled.
const cg = process.env.BUILD_TARGET === "cg",
  /** The build for the hidden test address: the CrazyGames build in its own folder, so that it is never uploaded by mistake. */
  test = process.env.TEST_BUILD === "1",
  path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** The CrazyGames page loads their SDK (v3) before the game. */
const cgPage: Plugin = { name: "cg-page", transformIndexHtml: () => [{ tag: "script", attrs: { src: "https://sdk.crazygames.com/crazygames-sdk-v3.js" }, injectTo: "head-prepend" }] };

export default defineConfig({
  base: "./",
  plugins: cg ? [cgPage] : [],
  // Crash reports go to the admin analytics from our own site only; the CrazyGames package sends nothing anywhere.
  define: { __CRASH_URL__: JSON.stringify(test || !cg ? "https://geenius.fun/_e" : ""), __TESTERS__: JSON.stringify(test || !cg) },
  build: { target: "es2022", chunkSizeWarningLimit: 900, outDir: test ? "dist-test" : cg ? "dist-cg" : "dist" },
  resolve: { alias: { "#platform": path(`./src/platform/${cg ? "cg" : "hub"}.ts`), ...(cg ? {} : { "@geenius/shell": path("../geenius-hub/shell/hub.js") }) } },
});
