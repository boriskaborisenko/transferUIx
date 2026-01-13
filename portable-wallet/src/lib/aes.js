import CryptoJS from 'crypto-js';

/**
 * Decrypts AES string using CryptoJS and parses JSON.
 * Supports input either as raw string OR JSON containing { string }.
 */
export function decryptKeysJson({ key, encryptedPayload }) {
  if (!key) throw new Error('Missing AES key');
  if (!encryptedPayload) throw new Error('Missing encrypted payload');
  const cipherText = normalizeEncrypted(encryptedPayload);

  const bytes = CryptoJS.AES.decrypt(cipherText, key);
  const text = bytes.toString(CryptoJS.enc.Utf8);

  if (!text) {
    throw new Error('AES decrypt produced empty result (wrong key or payload)');
  }

  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.keys)) {
    throw new Error('Decrypted JSON must contain { keys: [...] }');
  }

  return parsed;
}

function normalizeEncrypted(payload) {
  // If payload is already a string: use as-is.
  if (typeof payload === 'string') return payload.trim();

  // If payload is JSON object with "string" field: use that.
  if (payload && typeof payload === 'object' && typeof payload.string === 'string') {
    return payload.string.trim();
  }

  throw new Error('Encrypted payload must be a string or an object with { string }');
}
