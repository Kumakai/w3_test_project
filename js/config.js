// kumakami.space — network & contract settings.
// TEST NETWORK ONLY. Nothing here should ever point at a mainnet.
window.KUMA_CONFIG = {
  targetChain: {
    chainId: '0xaa36a7',            // 11155111 in hex
    chainIdDec: 11155111,
    chainName: 'Sepolia',
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
    // Only used if the wallet doesn't already know Sepolia (MetaMask ships with it).
    rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
    blockExplorerUrls: ['https://sepolia.etherscan.io']
  },

  // Friendly names for networks a visitor might be on by mistake.
  knownChains: {
    '0x1': 'Ethereum Mainnet',
    '0xaa36a7': 'Sepolia',
    '0x4268': 'Holesky',
    '0x89': 'Polygon',
    '0xa': 'OP Mainnet',
    '0xa4b1': 'Arbitrum One',
    '0x2105': 'Base',
    '0x38': 'BNB Smart Chain',
    '0x539': 'Localhost 1337',
    '0x7a69': 'Localhost 31337'
  },

  // Filled in after the leaderboard contract is deployed.
  leaderboardAddress: null
};
