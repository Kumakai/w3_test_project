// Tiny static file server matching the live site layout: node scripts/serve.js [port]
//   /        -> hub/
//   /token/  -> frontend/ (KUMA token dApp), with ethers.js served from node_modules
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";

const projectRoot = join(import.meta.dirname, "..");
const hubRoot = join(projectRoot, "hub");
const tokenRoot = join(projectRoot, "frontend");
// ethers.js is served from node_modules so the page needs no CDN.
const ethersFile = join(projectRoot, "node_modules", "ethers", "dist", "ethers.min.js");
const port = Number(process.argv[2] ?? 5173);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };

function resolve(urlPath) {
  if (urlPath === "/token/lib/ethers.min.js") return ethersFile;
  const [root, rel] = urlPath.startsWith("/token/")
    ? [tokenRoot, urlPath.slice("/token".length)]
    : [hubRoot, urlPath];
  const file = normalize(join(root, rel.endsWith("/") ? rel + "index.html" : rel));
  return file === root || file.startsWith(root + sep) ? file : null;
}

createServer(async (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  // The dApp uses relative paths, so /token must end with a slash.
  if (urlPath === "/token") return res.writeHead(301, { Location: "/token/" }).end();
  const file = resolve(urlPath);
  if (!file) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(port, () => console.log(`Site running at http://localhost:${port} (token dApp at /token/)`));
