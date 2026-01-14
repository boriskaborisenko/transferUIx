import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { decryptKeysJson } from '../lib/aes.js';

function safeMaskPk(pk) {
  if (!pk || typeof pk !== 'string') return '';
  const s = pk.trim();
  if (s.length <= 10) return '***';
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

function EyeIcon({ open }) {
  return (
    <span className="mono" style={{ fontSize: 12, opacity: 0.9 }}>
      {open ? '🙈' : '👁'}
    </span>
  );
}

function SecretInput({ label, value, onChange, placeholder }) {
  const [show, setShow] = useState(false);

  return (
    <div>
      <div className="label">{label}</div>
      <div className="inputWrap">
        <input
          className="input mono inputPadRight"
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
        />
        <button
          type="button"
          className="eyeBtn"
          onClick={() => setShow((v) => !v)}
          disabled={!value}
          title={show ? 'Hide' : 'Show'}
        >
          <EyeIcon open={show} />
        </button>
      </div>
    </div>
  );
}

export default function KeyLoader({ onLoaded }) {
  const [aesKey, setAesKey] = useState('');
  const [rawUrl, setRawUrl] = useState('');
  const [rpcUrl, setRpcUrl] = useState('https://bsc-dataseed.binance.org');
  const [loading, setLoading] = useState(false);

  const canLoad = useMemo(() => {
    return Boolean(aesKey.trim() && rawUrl.trim() && rpcUrl.trim());
  }, [aesKey, rawUrl, rpcUrl]);

  async function handleLoad() {
    setLoading(true);
    try {
      const res = await fetch(rawUrl.trim(), { cache: 'no-store' });
      if (!res.ok) throw new Error(`Fetch failed: ${res.status} ${res.statusText}`);

      const contentType = res.headers.get('content-type') || '';
      let payload;

      if (contentType.includes('application/json')) {
        payload = await res.json();
      } else {
        payload = await res.text();
      }

      const parsed = decryptKeysJson({ key: aesKey.trim(), encryptedPayload: payload });

      // Pretty JSON for textarea
      const decryptedJson = JSON.stringify(parsed, null, 2);

      const keys = parsed.keys.map((k) => ({
        ref: String(k.ref ?? ''),
        address: String(k.address ?? ''),
        pk: String(k.pk ?? ''),
        type: String(k.type ?? ''),
        pkMasked: safeMaskPk(String(k.pk ?? '')),
      }));

      toast.success(`Keys loaded: ${keys.length}`);
      onLoaded({
        aesKey: aesKey.trim(),
        rawUrl: rawUrl.trim(),
        rpcUrl: rpcUrl.trim(),
        keys,
        decryptedJson,
      });
    } catch (e) {
      toast.error(e?.message || 'LOAD_ERROR');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <div className="cardTitle">
        <h2>01. Load encrypted keys</h2>
        <span className="badge">AES → JSON</span>
      </div>

      <div className="row">
        <SecretInput
          label="AES key"
          value={aesKey}
          onChange={(e) => setAesKey(e.target.value)}
          placeholder="Enter AES key…"
        />
      </div>

      <div className="row two">
        <SecretInput
          label="rawUrl (encrypted file)"
          value={rawUrl}
          onChange={(e) => setRawUrl(e.target.value)}
          placeholder="https://…"
        />
        <SecretInput
          label="RPC URL"
          value={rpcUrl}
          onChange={(e) => setRpcUrl(e.target.value)}
          placeholder="https://…"
        />
      </div>

      <div className="row">
        <button className="button" onClick={handleLoad} disabled={!canLoad || loading}>
          {loading ? 'Loading…' : 'Load & Decrypt'}
        </button>
        <div className="sub">
          Keys are kept in memory only. No localStorage. No logging of private keys.
        </div>
      </div>
    </div>
  );
}
