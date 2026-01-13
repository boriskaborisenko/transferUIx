/**
 * Minimal token config for USDT on common BSC networks.
 * If chainId is unknown, we will still allow native BNB, but USDT may be unavailable.
 */
export function getUsdtConfig(chainId) {
  const map = {
    56: { symbol: 'USDT', address: '0x55d398326f99059fF775485246999027B3197955', decimals: 18 }, // BSC Mainnet
    97: { symbol: 'USDT', address: '0x206eC6e9446AEab33a003e631c482FFC16a1529d', decimals: 18 }, // BSC Testnet (example)
  };

  return map[chainId] || null;
}
