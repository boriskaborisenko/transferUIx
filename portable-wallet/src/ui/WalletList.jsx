import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';

function normType(t) {
  return String(t || '').trim().toUpperCase() || 'UNKNOWN';
}

function groupOrder(type) {
  if (type === 'GAS') return 0;
  if (type === 'VAULT') return 1;
  return 2;
}

function shortAddr(addr) {
  const s = String(addr || '');
  if (s.length <= 12) return s;
  return `${s.slice(0, 5)}…${s.slice(-4)}`;
}

function labelFor(w) {
  return [
    `BNB:${w.bnbHuman ?? '…'}`,
    `USDT:${w.usdtHuman ?? '…'}`,
    shortAddr(w.address),
    w.ref || 'no-ref',
  ].join(' | ');
}

async function copyToClipboard(text) {
  // Modern
  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Fallback
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}

export default function WalletList({ chainId, entries, selectedRef, onSelect, decryptedJson }) {
  const [showJson, setShowJson] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map();
    (entries || []).forEach((w) => {
      const t = normType(w.type);
      if (!map.has(t)) map.set(t, []);
      map.get(t).push(w);
    });

    for (const [t, arr] of map.entries()) {
      arr.sort((a, b) => (a.ref || a.address).localeCompare(b.ref || b.address));
      map.set(t, arr);
    }

    const groups = Array.from(map.entries()).map(([type, items]) => ({ type, items }));
    groups.sort((a, b) => {
      const ao = groupOrder(a.type);
      const bo = groupOrder(b.type);
      if (ao !== bo) return ao - bo;
      return a.type.localeCompare(b.type);
    });

    return groups;
  }, [entries]);

  const total = entries?.length || 0;

  async function handleCopy() {
    try {
      if (!decryptedJson) return;
      await copyToClipboard(decryptedJson);
      toast.success('Decrypted JSON copied');
    } catch (e) {
      toast.error(e?.message || 'COPY_ERROR');
    }
  }

  return (
    <div className="card">
      <div className="cardTitle">
        <h2>02. Wallets & balances</h2>
        <span className="badge">
          chainId: {chainId ?? '—'} | {total} wallets
        </span>
      </div>

      <div className="row">
        <div>
          <div className="label">Select wallet (sender)</div>
          <select
            className="select mono"
            value={selectedRef || ''}
            onChange={(e) => onSelect(e.target.value)}
            disabled={!total}
          >
            <option value="" disabled>
              {total ? 'Choose…' : 'Load keys first…'}
            </option>

            {grouped.map((g) => (
              <optgroup key={g.type} label={`${g.type} (${g.items.length})`}>
                {g.items.map((w) => (
                  <option key={w.ref || w.address} value={w.ref}>
                    {labelFor(w)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <div className="sub">
            Grouped by type: GAS → VAULT → others. PK is not shown in the list.
          </div>
        </div>
      </div>

      {!!total && (
        <>
          <div className="row two">
            <button
              className="button secondary"
              type="button"
              onClick={() => setShowJson((v) => !v)}
              disabled={!decryptedJson}
            >
              {showJson ? 'Hide decrypted JSON' : 'Show decrypted JSON'}
            </button>

            <button
              className="button secondary"
              type="button"
              onClick={handleCopy}
              disabled={!decryptedJson}
            >
              Copy
            </button>
          </div>

          {showJson && (
            <div className="row">
              <div>
                <div className="label">Decrypted JSON (read-only)</div>
                <textarea className="textarea mono" value={decryptedJson || ''} readOnly />
              </div>
            </div>
          )}

          <div className="hr" />
          <div className="sub">Tip: if balances are “…” — we are still fetching, or RPC is slow.</div>
        </>
      )}
    </div>
  );
}
