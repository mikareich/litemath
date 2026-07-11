const files: Record<string, string> = {
  "/": "demo/index.html",
  "/demo/main.js": "demo/main.js",
  "/demo/demo.css": "demo/demo.css",
  "/packages/core/dist/index.js": "packages/core/dist/index.js",
  "/packages/core/theme.css": "packages/core/theme.css",
};

const port = Number(Bun.env.PORT ?? 3000);

Bun.serve({
  port,
  fetch(request) {
    const path = files[new URL(request.url).pathname];
    return path ? new Response(Bun.file(path)) : new Response("Not found", { status: 404 });
  },
});

console.log(`LiteMathInput demo: http://localhost:${port}`);
