import { serve } from "bun";
import path from "path";

// ─── Port configuration ───────────────────────────────────────────
// PORT 5173 serves the Bun static SPA mini-service.
// Port matrix (verified — no conflicts):
//   - Next.js dev server   : 3001  (package.json: "next dev -p 3001")
//   - Next.js prod (standalone): 3000  (server.js, PORT env; deploy.sh APP_PORT)
//   - Caddy reverse proxy  : 81    (Caddyfile)
//   - This mini-service    : 5173  (this file)
// 5173 !== 3001, so this mini-service does not collide with Next.js dev.
const PORT = 5173;
const DIST_DIR = process.env.DIST_DIR || path.join(process.cwd(), "dist");

serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    let path = url.pathname;

    // SPA fallback: serve index.html for all non-file routes
    // Try to serve the file first, if not found, serve index.html
    if (path === "/") path = "/index.html";

    try {
      const file = Bun.file(DIST_DIR + path);
      if (await file.exists()) {
        return new Response(file);
      }
    } catch {
      // File not found, fall through to index.html
    }

    // SPA fallback
    try {
      const indexFile = Bun.file(DIST_DIR + "/index.html");
      if (await indexFile.exists()) {
        return new Response(indexFile, {
          headers: { "Content-Type": "text/html" },
        });
      }
    } catch {
      // index.html not found
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`QuranPulse static server running on http://localhost:${PORT}`);

