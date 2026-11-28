// kumakami.space — Connect Wallet (MetaMask / any EIP-1193 wallet).
// Read-only: requests accounts and network switches. Never asks for keys or signatures.
(() => {
  'use strict';

  const CFG = window.KUMA_CONFIG;
  const TARGET = CFG.targetChain;
  const $ = (id) => document.getElementById(id);

  const el = {
    state: $('w-state'),
    stateDot: $('w-state-dot'),
    address: $('w-address'),
    network: $('w-network'),
    netFlag: $('w-net-flag'),
    balance: $('w-balance'),
    msg: $('w-msg'),
    rowAddress: $('row-address'),
    rowBalance: $('row-balance'),
    noWallet: $('no-wallet'),
    mobileLink: $('mobile-link'),
    fileWarn: $('file-warn'),
    wrongNet: $('wrong-net'),
    wrongNetName: $('wrong-net-name'),
    btnConnect: $('btn-connect'),
    btnSwitch: $('btn-switch'),
    btnCopy: $('btn-copy'),
    btnDisconnect: $('btn-disconnect'),
    linkExplorer: $('link-explorer')
  };

  let provider = null;
  let account = null;
  let chainId = null;
  let busy = false;

  // ---------- helpers ----------
  const short = (a) => a.slice(0, 6) + '…' + a.slice(-4);
  const isTarget = (id) => (id || '').toLowerCase() === TARGET.chainId;

  function chainLabel(id) {
    if (!id) return 'unknown';
    const hex = id.toLowerCase();
    const name = CFG.knownChains[hex] || 'Unknown network';
    return `${name} (${parseInt(hex, 16)})`;
  }

  function formatEth(hexWei) {
    const wei = BigInt(hexWei);
    const unit = 10n ** 18n;
    const whole = wei / unit;
    const frac = ((wei % unit) * 10000n) / unit;
    return `${whole}.${frac.toString().padStart(4, '0')}`;
  }

  function say(text, kind = '') {
    el.msg.textContent = text ? '> ' + text : '';
    el.msg.dataset.kind = kind;
  }

  function errText(err) {
    if (!err) return 'Unknown error.';
    if (err.code === 4001) return 'Request rejected in wallet.';
    if (err.code === -32002) return 'A request is already open in MetaMask. Open the extension to finish it.';
    return err.message || String(err);
  }

  function pickProvider() {
    const eth = window.ethereum;
    if (!eth) return null;
    // Several wallet extensions installed: prefer MetaMask.
    if (Array.isArray(eth.providers) && eth.providers.length) {
      return eth.providers.find((p) => p.isMetaMask) || eth.providers[0];
    }
    return eth;
  }

  // ---------- render ----------
  function setState(label, mode) {
    el.state.textContent = label;
    el.stateDot.dataset.mode = mode; // off | warn | ok
  }

  function render() {
    const hasWallet = !!provider;
    const connected = hasWallet && !!account;
    const onTarget = connected && isTarget(chainId);

    el.noWallet.hidden = hasWallet;
    el.btnConnect.hidden = !hasWallet || connected;
    el.btnConnect.disabled = busy;
    el.btnDisconnect.hidden = !connected;
    el.btnCopy.hidden = !connected;
    el.linkExplorer.hidden = !connected;
    el.rowAddress.hidden = !connected;
    el.rowBalance.hidden = !connected;
    el.wrongNet.hidden = !connected || onTarget;
    el.btnSwitch.disabled = busy;

    if (!hasWallet) {
      setState('NO WALLET DETECTED', 'off');
      el.network.textContent = '—';
      el.netFlag.textContent = '';
      return;
    }

    el.network.textContent = chainLabel(chainId);

    if (!connected) {
      setState(busy ? 'AWAITING WALLET…' : 'DISCONNECTED', busy ? 'warn' : 'off');
      el.netFlag.textContent = '';
      return;
    }

    el.address.textContent = short(account);
    el.address.title = account;
    el.linkExplorer.href = `${TARGET.blockExplorerUrls[0]}/address/${account}`;

    if (onTarget) {
      setState('CONNECTED', 'ok');
      el.netFlag.textContent = '[OK]';
      el.netFlag.dataset.kind = 'ok';
    } else {
      setState('WRONG NETWORK', 'warn');
      el.netFlag.textContent = '[WRONG]';
      el.netFlag.dataset.kind = 'warn';
      el.wrongNetName.textContent = chainLabel(chainId);
      el.balance.textContent = '—';
    }
  }

  async function refreshBalance() {
    if (!provider || !account || !isTarget(chainId)) return;
    el.balance.textContent = 'reading…';
    try {
      const wei = await provider.request({ method: 'eth_getBalance', params: [account, 'latest'] });
      el.balance.textContent = `${formatEth(wei)} SepoliaETH`;
    } catch {
      el.balance.textContent = 'unavailable';
    }
  }

  async function update() {
    render();
    await refreshBalance();
  }

  // ---------- actions ----------
  async function connect() {
    if (!provider || busy) return;
    busy = true;
    say('Requesting wallet access…');
    render();
    try {
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      account = accounts[0] || null;
      chainId = await provider.request({ method: 'eth_chainId' });
      say(isTarget(chainId) ? 'Uplink established.' : 'Connected, but not on Sepolia.', isTarget(chainId) ? 'ok' : 'warn');
    } catch (err) {
      say(errText(err), 'warn');
    } finally {
      busy = false;
      await update();
    }
  }

  async function switchToSepolia() {
    if (!provider || busy) return;
    busy = true;
    say('Asking wallet to switch to Sepolia…');
    render();
    try {
      await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: TARGET.chainId }] });
      say('Switched to Sepolia.', 'ok');
    } catch (err) {
      const code = err?.code ?? err?.data?.originalError?.code;
      if (code === 4902) {
        // Wallet doesn't know Sepolia yet: offer to add it.
        try {
          await provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: TARGET.chainId,
              chainName: TARGET.chainName,
              nativeCurrency: TARGET.nativeCurrency,
              rpcUrls: TARGET.rpcUrls,
              blockExplorerUrls: TARGET.blockExplorerUrls
            }]
          });
          say('Sepolia added to wallet.', 'ok');
        } catch (addErr) {
          say(errText(addErr), 'warn');
        }
      } else {
        say(code === 4001 ? 'Network switch cancelled.' : errText(err), 'warn');
      }
    } finally {
      busy = false;
      // chainChanged event updates chainId; re-read in case it doesn't fire.
      try { chainId = await provider.request({ method: 'eth_chainId' }); } catch { /* keep old */ }
      await update();
    }
  }

  async function disconnect() {
    // Dapps can't force-disconnect MetaMask; revoking permission is the closest thing.
    try {
      await provider.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] });
    } catch { /* older wallets: just forget locally */ }
    account = null;
    say('Disconnected. Site permission revoked.');
    await update();
  }

  async function copyAddress() {
    if (!account) return;
    try {
      await navigator.clipboard.writeText(account);
      say('Address copied to clipboard.', 'ok');
    } catch {
      say(account);
    }
  }

  // ---------- startup ----------
  async function attach(p) {
    provider = p;
    provider.on?.('accountsChanged', (accs) => {
      account = accs[0] || null;
      if (!account) say('Wallet disconnected.');
      update();
    });
    provider.on?.('chainChanged', (id) => {
      chainId = id;
      say(isTarget(id) ? 'Network: Sepolia.' : `Network changed to ${chainLabel(id)}.`, isTarget(id) ? 'ok' : 'warn');
      update();
    });

    try {
      chainId = await provider.request({ method: 'eth_chainId' });
      // Silent check: already approved this site before? (no popup)
      const accs = await provider.request({ method: 'eth_accounts' });
      account = accs[0] || null;
    } catch { /* wallet locked or busy: stay disconnected */ }
    await update();
  }

  function showNoWallet() {
    provider = null;
    if (location.protocol === 'file:') el.fileWarn.hidden = false;
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && location.protocol === 'https:') {
      el.mobileLink.href = `https://metamask.app.link/dapp/${location.host}${location.pathname}`;
      el.mobileLink.hidden = false;
    }
    render();
  }

  el.btnConnect.addEventListener('click', connect);
  el.btnSwitch.addEventListener('click', switchToSepolia);
  el.btnDisconnect.addEventListener('click', disconnect);
  el.btnCopy.addEventListener('click', copyAddress);

  setState('SCANNING FOR WALLET…', 'warn');
  const found = pickProvider();
  if (found) {
    attach(found);
  } else {
    // Some wallets inject a moment after page load.
    let done = false;
    window.addEventListener('ethereum#initialized', () => {
      if (done) return;
      done = true;
      const p = pickProvider();
      p ? attach(p) : showNoWallet();
    }, { once: true });
    setTimeout(() => {
      if (done) return;
      done = true;
      const p = pickProvider();
      p ? attach(p) : showNoWallet();
    }, 1500);
  }
})();
