// Assembles the public website in _site/: the frontend files plus ethers.js.
// Local-only files (contract.local.json) are left out.
import { cpSync, mkdirSync, rmSync } from "node:fs";

rmSync("_site", { recursive: true, force: true });
cpSync("frontend", "_site", {
  recursive: true,
  filter: (src) => !src.endsWith("contract.local.json"),
});
mkdirSync("_site/vendor", { recursive: true });
cpSync("node_modules/ethers/dist/ethers.min.js", "_site/vendor/ethers.min.js");
console.log("Built the website in _site/");
