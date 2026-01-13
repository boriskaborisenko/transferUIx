import { ethers } from 'ethers';

const ERC20_ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
];

/**
 * Sends native coin (BNB) from private key wallet.
 */
export async function sendNative({ provider, fromPk, to, amountEther }) {
  if (!fromPk) throw new Error('Missing fromPk');
  if (!to) throw new Error('Missing recipient');
  if (!amountEther) throw new Error('Missing amount');

  const wallet = new ethers.Wallet(fromPk, provider);
  const value = ethers.parseEther(String(amountEther));

  const tx = await wallet.sendTransaction({ to, value });
  return tx;
}

/**
 * Sends ERC20 token (USDT) from private key wallet.
 */
export async function sendErc20({ provider, fromPk, tokenAddress, to, amount, decimals }) {
  if (!fromPk) throw new Error('Missing fromPk');
  if (!tokenAddress) throw new Error('Missing tokenAddress');
  if (!to) throw new Error('Missing recipient');
  if (amount === undefined || amount === null || amount === '') throw new Error('Missing amount');
  if (decimals === undefined || decimals === null) throw new Error('Missing decimals');

  const wallet = new ethers.Wallet(fromPk, provider);
  const c = new ethers.Contract(tokenAddress, ERC20_ABI, wallet);
  const raw = ethers.parseUnits(String(amount), decimals);

  const tx = await c.transfer(to, raw);
  return tx;
}
