# w3_test_project

Personal web3 test project behind **kumakami.space** (Sepolia test network only):

- **Hub** (`/`): terminal-style landing page with a Connect Wallet panel (address, network, balance, switch to Sepolia).
- **KUMA token** (`/token/`): an ERC-20 token plus a small dApp that connects to MetaMask and lets you send and mint it.

Coming later: an on-chain leaderboard for New World Order runs. Scores are reported by the game in the browser and can be faked: it's a demo, not a competition.

- `contracts/KumaToken.sol`: the token. 100,000 KUMA go to the deployer, the owner can mint more up to a 1,000,000 cap, and anyone can burn their own tokens. Built on OpenZeppelin.
- `test/KumaToken.ts`: tests (Hardhat 3 + Mocha + ethers).
- `ignition/modules/KumaToken.ts`: deployment module (Hardhat Ignition).
- `hub/`: the kumakami.space landing page (plain HTML/CSS/JS, no libraries).
- `frontend/`: the KUMA token dApp, published at `/token/` (plain HTML/JS + ethers.js, no build step).

## Requirements

- [Node.js](https://nodejs.org) 22 or newer
- [MetaMask](https://metamask.io) in your browser

## Setup

```bash
npm install
```

## Run the tests

```bash
npm test
```

## Try it locally

Use three terminals, all in the project folder.

1. Start a local blockchain. It prints 20 test accounts with their private keys; leave it running.

   ```bash
   npm run node
   ```

2. Deploy the token to it. This also writes `frontend/contract.local.json` so the page knows the contract address.

   ```bash
   npm run deploy:local
   ```

3. Start the website, then open http://localhost:5173 (hub) and http://localhost:5173/token/ (token dApp)

   ```bash
   npm run frontend
   ```

In MetaMask:

- **Add the local network:** Settings → Networks → Add network manually. Use RPC URL `http://127.0.0.1:8545`, chain ID `31337`, currency symbol `ETH`.
- **Import Account #0** using the private key printed by `npm run node`. That account deployed the token, so it holds the 100,000 KUMA and can mint.

> ⚠️ The Hardhat test keys are public. Never send real funds to them or use them on a real network.

If you restart `npm run node`, the chain starts empty again: run `npm run deploy:local` again. In MetaMask, use *Settings → Advanced → Clear activity tab data* so it forgets the old transactions.

## Deploy to the Sepolia testnet (optional)

You need a Sepolia RPC URL (for example from Alchemy or Infura) and a wallet with some Sepolia test ETH from a faucet. Store both in Hardhat's encrypted keystore, never in a file in this repo:

```bash
npx hardhat keystore set SEPOLIA_RPC_URL
```

```bash
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

Then deploy:

```bash
npm run deploy:sepolia
```

This writes the address to `frontend/contract.json`. Commit and push that file, and the live website at kumakami.space picks it up. Switch MetaMask to Sepolia and the page will use that deployment.

## Website (kumakami.space)

The hub is live at https://kumakami.space and the token dApp at https://kumakami.space/token/. Both update automatically:

1. Push to the `kumakami_space` branch.
2. The **Publish site** GitHub Action (`.github/workflows/publish-site.yml`) runs `npm run build:site`, which copies `hub/` into `_site/` and `frontend/` plus ethers.js into `_site/token/`, and pushes that to the `site` branch.
3. Hostinger auto-deploys the `site` branch to the website.

Don't edit the `site` branch by hand: it's overwritten on every publish.

To preview the exact files that get published, run `npm run build:site` and look in `_site/`.

## Troubleshooting

- **"Couldn't download compiler version list"**: your network blocks `binaries.soliditylang.org`. Install the compiler from npm somewhere outside the project (`npm install solc@0.8.28`) and set `SOLC_PATH` to its `node_modules/solc/soljson.js` before running Hardhat.
