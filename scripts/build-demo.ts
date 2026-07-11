import { copyFile, mkdir, rm } from "node:fs/promises";

const output = "dist-demo";
const files = [
  ["demo/index.html", `${output}/index.html`],
  ["demo/main.js", `${output}/demo/main.js`],
  ["demo/demo.css", `${output}/demo/demo.css`],
  ["packages/core/dist/index.js", `${output}/packages/core/dist/index.js`],
  ["packages/core/theme.css", `${output}/packages/core/theme.css`],
] as const;

await rm(output, { force: true, recursive: true });
await Promise.all([
  mkdir(`${output}/demo`, { recursive: true }),
  mkdir(`${output}/packages/core/dist`, { recursive: true }),
]);
await Promise.all(files.map(([source, destination]) => copyFile(source, destination)));

console.log(`Production demo built in ${output}/`);
