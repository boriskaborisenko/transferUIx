import { ethers } from 'ethers';

const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

/**
 * Returns native balance in wei (bigint).
 */
export async function getNativeBalance(provider, address) {
  return await provider.getBalance(address);
}

/**
 * Returns ERC20 balance in token units (bigint).
 */
export async function getErc20Balance(provider, tokenAddress, owner) {
  const c = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
  return await c.balanceOf(owner);
}

/**
 * Formats bigint with decimals into human string.
 */
export function formatUnitsSafe(value, decimals, maxFrac = 6) {
  try {
    const s = ethers.formatUnits(value ?? 0n, decimals);
    // Trim to maxFrac without rounding for operator view (simple).
    const [a, b] = s.split('.');
    if (!b) return a;
    return `${a}.${b.slice(0, maxFrac)}`.replace(/\.$/, '');
  } catch {
    return '0';
  }
}
