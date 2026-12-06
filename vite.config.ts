import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// BUILD_TARGET=hub (default) or cg picks the @geenius/shell adapter (../geenius-hub/shell).
const target = process.env.BUILD_TARGET === "cg" ? "cg" : "hub";

export default defineConfig({
  base: "./",
  build: { outDir: target === "cg" ? "dist-cg" : "dist" },
  resolve: { alias: { "@geenius/shell": fileURLToPath(new URL(`../geenius-hub/shell/${target}.js`, import.meta.url)) } },
});
