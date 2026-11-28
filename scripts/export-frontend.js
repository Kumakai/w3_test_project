// Copies the deployed KumaToken address + ABI into frontend/contract.json
// so the web page knows which contract to talk to.
//
// Usage: node scripts/export-frontend.js <chainId>   (31337 = local node, 11155111 = Sepolia)
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const chainId = Number(process.argv[2] ?? 31337);
const deployed = `ignition/deployments/chain-${chainId}/deployed_addresses.json`;
const artifact = "artifacts/contracts/KumaToken.sol/KumaToken.json";

if (!existsSync(deployed)) {
  console.error(`No deployment found at ${deployed}. Deploy first.`);
  process.exit(1);
}

const address = JSON.parse(readFileSync(deployed, "utf8"))["KumaTokenModule#KumaToken"];
const { abi } = JSON.parse(readFileSync(artifact, "utf8"));

// The local chain resets on every restart, so it goes in a git-ignored file.
const out = chainId === 31337 ? "frontend/contract.local.json" : "frontend/contract.json";
let all = {};
if (existsSync(out)) all = JSON.parse(readFileSync(out, "utf8"));
all[chainId] = { address, abi };
writeFileSync(out, JSON.stringify(all, null, 2) + "\n");
console.log(`Wrote KumaToken ${address} (chain ${chainId}) to ${out}`);
