import { rm } from "node:fs/promises";
import { build } from "esbuild";

await Promise.all([
  rm("packages/core/dist", { force: true, recursive: true }),
  rm("packages/react/dist", { force: true, recursive: true }),
  rm("packages/svelte/dist", { force: true, recursive: true }),
]);

await build({
  bundle: true,
  entryPoints: ["packages/core/src/index.ts"],
  format: "esm",
  outdir: "packages/core/dist",
  platform: "browser",
  sourcemap: true,
  target: "es2020",
});
