import { ethers } from 'ethers';

/**
 * Creates a JsonRpcProvider for the given RPC URL.
 */
export function makeProvider(rpcUrl) {
  if (!rpcUrl) throw new Error('Missing RPC URL');
  return new ethers.JsonRpcProvider(rpcUrl);
}

/**
 * Reads chainId from provider.
 */
export async function getChainId(provider) {
  const net = await provider.getNetwork();
  return Number(net.chainId);
}
