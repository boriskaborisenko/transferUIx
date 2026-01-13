import React, { useMemo, useState } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import KeyLoader from './ui/KeyLoader.jsx';
import WalletList from './ui/WalletList.jsx';
import SendForm from './ui/SendForm.jsx';

import { makeProvider, getChainId } from './lib/rpc.js';
import { getUsdtConfig } from './lib/tokens.js';
import { getNativeBalance, getErc20Balance, formatUnitsSafe } from './lib/balances.js';
import { sendNative, sendErc20 } from './lib/send.js';

export default function App() {
  const [rpcUrl, setRpcUrl] = useState('');
  const [provider, setProvider] = useState(null);
  const [chainId, setChainId] = useState(null);

  const [keys, setKeys] = useState([]); // [{ref,address,pk,type,pkMasked}]
  const [entries, setEntries] = useState([]); // keys + balances
  const [selectedRef, setSelectedRef] = useState('');
  const [busySend, setBusySend] = useState(false);

  const [decryptedJson, setDecryptedJson] = useState('');

  const usdtConfig = useMemo(() => (chainId ? getUsdtConfig(chainId) : null), [chainId]);

  const fromWallet = useMemo(() => {
    if (!selectedRef) return null;
    return entries.find((e) => e.ref === selectedRef) || null;
  }, [selectedRef, entries]);

  async function onLoaded({ rpcUrl: rpc, keys: loadedKeys, decryptedJson: dj }) {
    try {
      const p = makeProvider(rpc);
      const cid = await getChainId(p);

      setRpcUrl(rpc);
      setProvider(p);
      setChainId(cid);

      setDecryptedJson(dj || '');

      setKeys(loadedKeys);
      setEntries(
        loadedKeys.map((k) => ({
          ...k,
          bnbWei: null,
          usdtRaw: null,
          bnbHuman: '…',
          usdtHuman: '…',
        }))
      );
      setSelectedRef(loadedKeys[0]?.ref || '');

      toast.info(`RPC connected. chainId=${cid}`);

      void fetchAllBalances({ provider: p, chainId: cid, keys: loadedKeys });
    } catch (e) {
      toast.error(e?.message || 'INIT_ERROR');
    }
  }

  async function fetchAllBalances({ provider: p, chainId: cid, keys: ks }) {
    const usdt = getUsdtConfig(cid);

    try {
      const results = await Promise.all(
        ks.map(async (w) => {
          const bnbWei = await getNativeBalance(p, w.address);

          let usdtRaw = null;
          if (usdt?.address) {
            try {
              usdtRaw = await getErc20Balance(p, usdt.address, w.address);
            } catch {
              usdtRaw = null;
            }
          }

          return { ref: w.ref, bnbWei, usdtRaw };
        })
      );

      setEntries((prev) => {
        const map = new Map(results.map((r) => [r.ref, r]));
        return prev.map((w) => {
          const r = map.get(w.ref);
          if (!r) return w;

          const bnbHuman = formatUnitsSafe(r.bnbWei, 18, 6);
          const usdtHuman =
            usdt?.decimals != null && r.usdtRaw != null
              ? formatUnitsSafe(r.usdtRaw, usdt.decimals, 4)
              : usdt
                ? '0'
                : 'n/a';

          return {
            ...w,
            bnbWei: r.bnbWei,
            usdtRaw: r.usdtRaw,
            bnbHuman,
            usdtHuman,
          };
        });
      });

      toast.success('Balances fetched');
      if (!usdt) toast.warn('USDT config not found for this chainId (USDT may show n/a)');
    } catch (e) {
      toast.error(e?.message || 'BALANCES_ERROR');
    }
  }

  async function handleSend({ asset, amount, to }) {
    if (!provider) return toast.error('No provider');
    if (!fromWallet) return toast.error('No sender selected');

    if (!to.startsWith('0x') || to.length < 10) {
      return toast.error('Recipient looks invalid');
    }

    setBusySend(true);
    try {
      let tx;

      if (asset === 'BNB') {
        tx = await sendNative({
          provider,
          fromPk: fromWallet.pk,
          to,
          amountEther: amount,
        });
      } else {
        if (!usdtConfig) throw new Error('USDT config missing for this chainId');
        tx = await sendErc20({
          provider,
          fromPk: fromWallet.pk,
          tokenAddress: usdtConfig.address,
          to,
          amount,
          decimals: usdtConfig.decimals,
        });
      }

      toast.info(`Tx sent: ${tx.hash}`);

      const receipt = await tx.wait();
      toast.success(`Confirmed in block ${receipt.blockNumber}`);

      void fetchAllBalances({ provider, chainId, keys });
    } catch (e) {
      toast.error(e?.message || 'SEND_ERROR');
    } finally {
      setBusySend(false);
    }
  }

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1 className="h1">Portable Wallet Console</h1>
          <div className="sub">
            AES → keys → balances → send (front-end only). No persistence. RPC:{' '}
            <span className="mono">{rpcUrl || '—'}</span>
          </div>
        </div>
        <div className="sub mono">
          {chainId ? (
            <>
              chainId: <span className="ok">{chainId}</span>
            </>
          ) : (
            'not connected'
          )}
        </div>
      </div>

      <div className="grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <KeyLoader onLoaded={onLoaded} />
          <WalletList
            chainId={chainId}
            entries={entries}
            selectedRef={selectedRef}
            onSelect={setSelectedRef}
            decryptedJson={decryptedJson}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <SendForm chainId={chainId} usdtConfig={usdtConfig} fromWallet={fromWallet} onSend={handleSend} busy={busySend} />

          <div className="card">
            <div className="cardTitle">
              <h2>Notes</h2>
              <span className="badge">operator</span>
            </div>
            <div className="sub">
              - Private keys are never stored; they remain in memory only.
              <br />- Do not use on compromised machines / browsers / extensions.
              <br />- If chainId is not 56/97, USDT config may be unknown (USDT shows n/a).
              <br />
            </div>
          </div>
        </div>
      </div>

      <ToastContainer position="bottom-right" autoClose={3500} newestOnTop />
    </div>
  );
}
