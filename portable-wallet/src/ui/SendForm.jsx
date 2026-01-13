import React, { useMemo, useState } from 'react';

export default function SendForm({
  chainId,
  usdtConfig,
  fromWallet,
  onSend,
  busy,
}) {
  const [asset, setAsset] = useState('BNB');
  const [amount, setAmount] = useState('');
  const [to, setTo] = useState('');

  const canSend = useMemo(() => {
    if (!fromWallet) return false;
    if (!to.trim()) return false;
    if (!amount || Number(amount) <= 0) return false;
    if (asset === 'USDT' && !usdtConfig) return false;
    return true;
  }, [fromWallet, to, amount, asset, usdtConfig]);

  const warnUsdt = asset === 'USDT' && !usdtConfig;

  function handleSubmit() {
    onSend({ asset, amount: amount.trim(), to: to.trim() });
  }

  return (
    <div className="card">
      <div className="cardTitle">
        <h2>03. Send</h2>
        <span className="badge">portable signer</span>
      </div>

      <div className="kv">
        <div className="k">From</div>
        <div className="v mono">
          {fromWallet ? `${fromWallet.ref} | ${fromWallet.type} | ${fromWallet.address}` : '—'}
        </div>
      </div>
      <div className="kv">
        <div className="k">Balances</div>
        <div className="v mono">
          {fromWallet ? `BNB: ${fromWallet.bnbHuman ?? '…'} | USDT: ${fromWallet.usdtHuman ?? (usdtConfig ? '…' : 'n/a')}` : '—'}
        </div>
      </div>
      <div className="kv">
        <div className="k">Network</div>
        <div className="v mono">
          chainId: {chainId ?? '—'} {chainId && chainId !== 56 && chainId !== 97 ? <span className="warn"> (USDT config unknown)</span> : null}
        </div>
      </div>

      <div className="row three" style={{ marginTop: 10 }}>
        <div>
          <div className="label">Asset</div>
          <select className="select mono" value={asset} onChange={(e) => setAsset(e.target.value)}>
            <option value="BNB">BNB</option>
            <option value="USDT">USDT</option>
          </select>
          {warnUsdt ? <div className="sub warn">USDT config is missing for this chainId.</div> : <div className="sub"> </div>}
        </div>
        <div>
          <div className="label">Amount</div>
          <input
            className="input mono"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={asset === 'BNB' ? '0.01' : '25'}
            autoComplete="off"
          />
        </div>
        <div>
          <div className="label">Recipient</div>
          <input
            className="input mono"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="0x…"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="row">
        <button className="button" disabled={!canSend || busy} onClick={handleSubmit}>
          {busy ? 'Sending…' : 'Send'}
        </button>
        <div className="sub">
          We do not persist secrets. Closing the tab clears everything.
        </div>
      </div>
    </div>
  );
}
