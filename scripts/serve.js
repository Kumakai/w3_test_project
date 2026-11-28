// Tiny static file server for the frontend: node scripts/serve.js [port]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = join(import.meta.dirname, "..", "frontend");
// ethers.js is served from node_modules so the page needs no CDN.
const ethersFile = join(import.meta.dirname, "..", "node_modules", "ethers", "dist", "ethers.min.js");
const port = Number(process.argv[2] ?? 5173);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };

createServer(async (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = urlPath === "/vendor/ethers.min.js"
    ? ethersFile
    : normalize(join(root, urlPath === "/" ? "index.html" : urlPath));
  if (file !== ethersFile && !file.startsWith(root)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(port, () => console.log(`Frontend running at http://localhost:${port}`));
