/**
 * Minimal static server with SPA fallback (like the Vercel/Netlify rewrites),
 * used by scripts/verify-browser.mjs. Usage: node scripts/serve-static.mjs <dir> <port>
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain",
};

export function startServer(dir, port) {
  return createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = normalize(join(dir, path));
    try {
      if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    } catch {
      file = extname(path) ? file : join(dir, "index.html");
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": TYPES[extname(file)] ?? "application/octet-stream",
        "cache-control": file.endsWith("sw.js") ? "no-cache" : "public, max-age=0",
      });
      res.end(body);
    } catch {
      res.writeHead(404).end("not found");
    }
  }).listen(Number(port), "127.0.0.1");
}

if (process.argv[1]?.endsWith("serve-static.mjs")) {
  const [dir = "dist/client", port = "4173"] = process.argv.slice(2);
  startServer(dir, port);
  console.log(`serving ${dir} on http://127.0.0.1:${port}`);
}
