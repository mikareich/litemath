import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const result = await build({
  bundle: true,
  entryPoints: ["packages/core/src/index.ts"],
  format: "esm",
  minify: true,
  platform: "browser",
  target: "es2020",
  treeShaking: true,
  write: false,
});

const output = result.outputFiles[0];
if (!output) throw new Error("esbuild produced no output");

const bytes = gzipSync(output.contents).byteLength;
console.log(`Core bundle: ${bytes} bytes (${(bytes / 1024).toFixed(2)} KiB) minified+gzip`);
if (bytes > 25_600) {
  console.error("Core bundle exceeds the 25,600 byte budget");
  process.exit(1);
}
