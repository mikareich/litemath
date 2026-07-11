import { rm } from "node:fs/promises";
import { build } from "esbuild";
import { compile } from "svelte/compiler";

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

await build({
  bundle: true,
  entryPoints: ["packages/react/src/index.tsx"],
  external: ["react", "react/jsx-runtime", "@litemath/core"],
  format: "esm",
  outdir: "packages/react/dist",
  platform: "browser",
  sourcemap: true,
  target: "es2020",
});

const run = async (args: string[]): Promise<void> => {
  const process = Bun.spawn(args, { stdout: "inherit", stderr: "inherit" });
  if (await process.exited) throw new Error(`${args.join(" ")} failed`);
};
await run(["bunx", "tsc", "-p", "packages/core/tsconfig.build.json"]);
await run(["bunx", "tsc", "-p", "packages/react/tsconfig.build.json"]);

const svelteSource = await Bun.file("packages/svelte/src/LiteMathInput.svelte").text();
compile(svelteSource, { filename: "LiteMathInput.svelte", generate: "client", modernAst: true });
await Bun.write("packages/svelte/dist/LiteMathInput.svelte", svelteSource);
await Bun.write("packages/svelte/dist/LiteMathInput.svelte.d.ts", `import type { Component } from "svelte";
import type { KeyboardLayout } from "@litemath/core";
export type LiteMathInputProps = { value?: string; onchange?: (value: string) => void; onsubmit?: (value: string) => void; keyboardLayout?: KeyboardLayout; class?: string; ariaLabel?: string };
declare const LiteMathInput: Component<LiteMathInputProps>;
export default LiteMathInput;
`);
