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

/**
 * Resolve a request pathname strictly within `distDir`, blocking path traversal
 * (`..`, encoded slashes/dots, null bytes, and sibling-prefix escapes).
 * Returns `null` if the pathname is malformed or escapes `distDir`.
 */
export function resolveSafeStaticPath(distDir: string, rawPathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return null;
  }

  if (decoded.includes("\0")) return null;

  // Normalize Windows backslashes so mixed separators cannot bypass containment checks
  const normalizedInput = decoded.replace(/\\/g, "/");
  const normalizedPath = normalizedInput === "/" ? "/index.html" : normalizedInput;
  const relative = normalizedPath.replace(/^\/+/, "");

  const resolvedDist = path.resolve(distDir);
  const distPrefix = resolvedDist.endsWith(path.sep) ? resolvedDist : resolvedDist + path.sep;
  const candidate = path.resolve(resolvedDist, relative);

  if (candidate !== resolvedDist && !candidate.startsWith(distPrefix)) {
    return null;
  }

  return candidate;
}

if (import.meta.main) {
  const resolvedDist = path.resolve(DIST_DIR);
  const indexPath = path.resolve(resolvedDist, "index.html");

  serve({
    port: PORT,
    async fetch(req) {
      const url = new URL(req.url);
      const safePath = resolveSafeStaticPath(resolvedDist, url.pathname);
      if (!safePath) {
        return new Response("Forbidden", { status: 403 });
      }

      // Try to serve the exact static file first, otherwise fall through to SPA index.html
      try {
        const file = Bun.file(safePath);
        if (safePath !== resolvedDist && (await file.exists())) {
          return new Response(file);
        }
      } catch {
        // File not readable, fall through to index.html
      }

      // SPA fallback
      try {
        const indexFile = Bun.file(indexPath);
        if (await indexFile.exists()) {
          return new Response(indexFile, {
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        }
      } catch {
        // index.html not found
      }

      return new Response("Not Found", { status: 404 });
    },
  });

  console.log(`QuranPulse static server running on http://localhost:${PORT}`);
}
