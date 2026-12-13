/** Helpers to put a tool's text input into a shareable URL hash (never sent to a server). */

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeShared(key: string, text: string): string {
  return `#s=${key}:${toBase64Url(text)}`;
}

export function decodeShared(key: string, hash: string): string | null {
  const prefix = `#s=${key}:`;
  if (!hash.startsWith(prefix)) return null;
  try {
    return fromBase64Url(hash.slice(prefix.length));
  } catch {
    return null;
  }
}

export const MAX_SHARE_URL_LENGTH = 8000;
