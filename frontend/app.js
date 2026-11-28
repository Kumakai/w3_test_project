import { ethers } from "./vendor/ethers.min.js";

const NETWORK_NAMES = { 1: "Ethereum", 11155111: "Sepolia", 31337: "Hardhat (local)" };

const $ = (id) => document.getElementById(id);
const state = { provider: null, signer: null, account: null, token: null, decimals: 18n };

let deployments = {};

function setStatus(message, kind = "") {
  const el = $("status");
  el.textContent = message;
  el.className = `status ${kind}`;
}

function fmt(value) {
  const n = Number(ethers.formatUnits(value, state.decimals));
  return n.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

function errorMessage(err) {
  if (err?.code === "ACTION_REJECTED") return "You rejected the request in your wallet.";
  if (err?.revert?.name) return `Contract refused: ${err.revert.name}`;
  return err?.shortMessage ?? err?.message ?? String(err);
}

// contract.json holds public deployments (committed, published to the website).
// contract.local.json holds the local Hardhat chain (git-ignored, only on your PC).
async function loadDeployments() {
  for (const file of ["contract.json", "contract.local.json"]) {
    try {
      const res = await fetch(file, { cache: "no-store" });
      if (res.ok) Object.assign(deployments, await res.json());
    } catch {
      // Missing file: nothing deployed there yet.
    }
  }
}

async function connect() {
  if (!window.ethereum) {
    setStatus("No wallet found. Install MetaMask (or another browser wallet) and reload.", "error");
    return;
  }
  try {
    state.provider = new ethers.BrowserProvider(window.ethereum);
    await state.provider.send("eth_requestAccounts", []);
    await refresh();
  } catch (err) {
    setStatus(errorMessage(err), "error");
  }
}

async function refresh() {
  state.provider = new ethers.BrowserProvider(window.ethereum);
  const accounts = await state.provider.send("eth_accounts", []);
  if (accounts.length === 0) {
    for (const id of ["wallet", "token", "transfer-card", "mint-card"]) $(id).hidden = true;
    $("connect").hidden = false;
    setStatus("Not connected.");
    return;
  }

  state.signer = await state.provider.getSigner();
  state.account = await state.signer.getAddress();
  const { chainId } = await state.provider.getNetwork();

  $("connect").hidden = true;
  $("wallet").hidden = false;
  $("address").textContent = state.account;
  $("network").textContent = `${NETWORK_NAMES[chainId] ?? "Unknown"} (chain ${chainId})`;
  $("eth-balance").textContent =
    `${Number(ethers.formatEther(await state.provider.getBalance(state.account))).toFixed(4)} ETH`;

  const deployment = deployments[chainId.toString()];
  if (!deployment) {
    state.token = null;
    for (const id of ["token", "transfer-card", "mint-card"]) $(id).hidden = true;
    $("kuma-balance").textContent = "–";
    const known = Object.keys(deployments).map((id) => NETWORK_NAMES[id] ?? `chain ${id}`);
    setStatus(
      known.length
        ? `KUMA isn't deployed on this network. Switch your wallet to: ${known.join(", ")}.`
        : "The KUMA token hasn't been deployed to a network yet.",
      "error",
    );
    return;
  }

  state.token = new ethers.Contract(deployment.address, deployment.abi, state.signer);
  const [decimals, symbol, balance, supply, maxSupply, owner] = await Promise.all([
    state.token.decimals(),
    state.token.symbol(),
    state.token.balanceOf(state.account),
    state.token.totalSupply(),
    state.token.MAX_SUPPLY(),
    state.token.owner(),
  ]);
  state.decimals = decimals;

  $("kuma-balance").textContent = `${fmt(balance)} ${symbol}`;
  $("contract").textContent = deployment.address;
  $("supply").textContent = `${fmt(supply)} ${symbol}`;
  $("max-supply").textContent = `${fmt(maxSupply)} ${symbol}`;
  $("owner").textContent = owner;

  $("token").hidden = false;
  $("transfer-card").hidden = false;
  $("mint-card").hidden = owner.toLowerCase() !== state.account.toLowerCase();
  setStatus("Connected.", "ok");
}

async function sendTx(form, buildTx, doneMessage) {
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    setStatus("Confirm the transaction in your wallet…");
    const tx = await buildTx();
    setStatus(`Waiting for confirmation… (${tx.hash.slice(0, 10)}…)`);
    await tx.wait();
    form.reset();
    await refresh();
    setStatus(doneMessage, "ok");
  } catch (err) {
    setStatus(errorMessage(err), "error");
  } finally {
    button.disabled = false;
  }
}

function readForm(toId, amountId) {
  const to = $(toId).value.trim();
  if (!ethers.isAddress(to)) throw new Error("That recipient isn't a valid address.");
  const amount = ethers.parseUnits($(amountId).value.trim(), state.decimals);
  if (amount <= 0n) throw new Error("Amount must be more than 0.");
  return { to: ethers.getAddress(to), amount };
}

$("connect").addEventListener("click", connect);

$("transfer-form").addEventListener("submit", (e) => {
  e.preventDefault();
  let input;
  try { input = readForm("transfer-to", "transfer-amount"); }
  catch (err) { return setStatus(errorMessage(err), "error"); }
  sendTx(e.target, () => state.token.transfer(input.to, input.amount), "Sent!");
});

$("mint-form").addEventListener("submit", (e) => {
  e.preventDefault();
  let input;
  try { input = readForm("mint-to", "mint-amount"); }
  catch (err) { return setStatus(errorMessage(err), "error"); }
  sendTx(e.target, () => state.token.mint(input.to, input.amount), "Minted!");
});

await loadDeployments();
if (window.ethereum) {
  window.ethereum.on?.("accountsChanged", () => refresh().catch((e) => setStatus(errorMessage(e), "error")));
  window.ethereum.on?.("chainChanged", () => refresh().catch((e) => setStatus(errorMessage(e), "error")));
  refresh().catch((e) => setStatus(errorMessage(e), "error"));
} else {
  setStatus("No wallet found. Install MetaMask (or another browser wallet) and reload.", "error");
}
