// Assembles the public website in _site/:
//   /        the kumakami.space hub (hub/)
//   /token/  the KUMA token dApp (frontend/) plus ethers.js
// Local-only files (contract.local.json) are left out.
import { cpSync, mkdirSync, rmSync } from "node:fs";

rmSync("_site", { recursive: true, force: true });
cpSync("hub", "_site", { recursive: true });
cpSync("frontend", "_site/token", {
  recursive: true,
  filter: (src) => !src.endsWith("contract.local.json"),
});
mkdirSync("_site/token/lib", { recursive: true });
cpSync("node_modules/ethers/dist/ethers.min.js", "_site/token/lib/ethers.min.js");
console.log("Built the website in _site/ (hub at /, token dApp at /token/)");
