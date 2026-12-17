export type SecretFormat = "env" | "kubeconfig" | "ssh" | "generic";

export interface EncryptedPayload {
  ciphertext: string; // base64url
  iv: string; // base64url
  salt?: string; // base64url (present if passphrase-protected)
  hasPassphrase: boolean;
  format: SecretFormat;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function derivePassphraseKey(
  passphrase: string,
  salt: Uint8Array,
  rawKeyBytes: Uint8Array
): Promise<CryptoKey> {
  const combined = new Uint8Array(rawKeyBytes.length + passphrase.length);
  combined.set(rawKeyBytes, 0);
  combined.set(new TextEncoder().encode(passphrase), rawKeyBytes.length);

  const baseKey = await crypto.subtle.importKey(
    "raw",
    combined,
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations: 120_000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptSecret(
  plaintext: string,
  format: SecretFormat,
  passphrase?: string
): Promise<{ payload: EncryptedPayload; urlKey: string }> {
  const rawKeyBytes = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encodedText = new TextEncoder().encode(plaintext);

  let aesKey: CryptoKey;
  let salt: string | undefined;
  const hasPassphrase = Boolean(passphrase && passphrase.trim().length > 0);

  if (hasPassphrase && passphrase) {
    const saltBytes = crypto.getRandomValues(new Uint8Array(16));
    salt = toBase64Url(saltBytes);
    aesKey = await derivePassphraseKey(passphrase, saltBytes, rawKeyBytes);
  } else {
    aesKey = await crypto.subtle.importKey(
      "raw",
      rawKeyBytes,
      { name: "AES-GCM" },
      false,
      ["encrypt"]
    );
  }

  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    aesKey,
    encodedText
  );

  return {
    payload: {
      ciphertext: toBase64Url(new Uint8Array(encryptedBuffer)),
      iv: toBase64Url(iv),
      salt,
      hasPassphrase,
      format,
    },
    urlKey: toBase64Url(rawKeyBytes),
  };
}

export async function decryptSecret(
  payload: EncryptedPayload,
  urlKey: string,
  passphrase?: string
): Promise<string> {
  const rawKeyBytes = fromBase64Url(urlKey);
  const iv = fromBase64Url(payload.iv);
  const ciphertext = fromBase64Url(payload.ciphertext);

  let aesKey: CryptoKey;
  if (payload.hasPassphrase) {
    if (!passphrase) {
      throw new Error("PASSPHRASE_REQUIRED");
    }
    if (!payload.salt) {
      throw new Error("Missing salt for passphrase-protected secret");
    }
    aesKey = await derivePassphraseKey(
      passphrase,
      fromBase64Url(payload.salt),
      rawKeyBytes
    );
  } else {
    aesKey = await crypto.subtle.importKey(
      "raw",
      rawKeyBytes as BufferSource,
      { name: "AES-GCM" },
      false,
      ["decrypt"]
    );
  }

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    aesKey,
    ciphertext as BufferSource
  );

  return new TextDecoder().decode(decryptedBuffer);
}

export interface StatelessEnvelope {
  payload: EncryptedPayload;
  expiresAt: number;
  urlKey: string;
}

export function encodeStatelessEnvelope(
  payload: EncryptedPayload,
  expiresAt: number,
  urlKey: string
): string {
  const json = JSON.stringify({ p: payload, e: expiresAt, k: urlKey });
  return toBase64Url(new TextEncoder().encode(json));
}

export function decodeStatelessEnvelope(
  hash: string
): StatelessEnvelope | null {
  try {
    const clean = hash.replace(/^#/, "");
    if (!clean) return null;
    const json = new TextDecoder().decode(fromBase64Url(clean));
    const parsed = JSON.parse(json) as {
      p?: EncryptedPayload;
      e?: number;
      k?: string;
    };
    if (!parsed?.p?.ciphertext || !parsed?.p?.iv || !parsed?.e || !parsed?.k) {
      return null;
    }
    return { payload: parsed.p, expiresAt: parsed.e, urlKey: parsed.k };
  } catch {
    return null;
  }
}
