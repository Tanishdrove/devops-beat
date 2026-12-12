export interface JwtDecodeResult {
  valid: boolean;
  error?: string;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  signature?: string;
  expiresAt?: Date;
  issuedAt?: Date;
  isExpired?: boolean;
  warnings: string[];
}

export interface PemCertResult {
  valid: boolean;
  error?: string;
  subject?: string;
  issuer?: string;
  notBefore?: Date;
  notAfter?: Date;
  daysRemaining?: number;
  isExpired?: boolean;
  sans: string[];
  serialHex?: string;
}

function decodeBase64UrlUtf8(str: string): string {
  const padded =
    str.replace(/-/g, "+").replace(/_/g, "/") +
    "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function decodeJwt(token: string): JwtDecodeResult {
  const trimmed = token.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3) {
    return {
      valid: false,
      error: "Expected 3 dot-separated JWT segments (header.payload.signature)",
      warnings: [],
    };
  }

  try {
    const header = JSON.parse(decodeBase64UrlUtf8(parts[0])) as Record<
      string,
      unknown
    >;
    const payload = JSON.parse(decodeBase64UrlUtf8(parts[1])) as Record<
      string,
      unknown
    >;
    const warnings: string[] = [];

    if (String(header.alg || "").toLowerCase() === "none") {
      warnings.push('JWT uses "alg: none" (unsigned token — insecure!)');
    }
    if (!payload.exp) {
      warnings.push("Token has no `exp` (expiration) claim.");
    }

    const expiresAt =
      typeof payload.exp === "number" ? new Date(payload.exp * 1000) : undefined;
    const issuedAt =
      typeof payload.iat === "number" ? new Date(payload.iat * 1000) : undefined;
    const isExpired = expiresAt ? expiresAt.getTime() < Date.now() : false;

    return {
      valid: true,
      header,
      payload,
      signature: parts[2],
      expiresAt,
      issuedAt,
      isExpired,
      warnings,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid Base64URL or JSON in JWT",
      warnings: [],
    };
  }
}

interface Asn1Node {
  tag: number;
  contentStart: number;
  contentEnd: number;
  nextOffset: number;
}

function readAsn1Node(bytes: Uint8Array, offset: number): Asn1Node {
  if (offset >= bytes.length) throw new Error("Unexpected end of ASN.1 data");
  const tag = bytes[offset];
  const lenByte = bytes[offset + 1];
  let lenOffset = offset + 2;
  let length = 0;

  if ((lenByte & 0x80) === 0) {
    length = lenByte;
  } else {
    const numOctets = lenByte & 0x7f;
    if (numOctets === 0 || numOctets > 4) {
      throw new Error("Unsupported ASN.1 length encoding");
    }
    for (let i = 0; i < numOctets; i++) {
      length = (length << 8) | bytes[lenOffset++];
    }
  }

  return {
    tag,
    contentStart: lenOffset,
    contentEnd: lenOffset + length,
    nextOffset: lenOffset + length,
  };
}

function readAsn1Children(bytes: Uint8Array, start: number, end: number): Asn1Node[] {
  const children: Asn1Node[] = [];
  let cursor = start;
  while (cursor < end) {
    const node = readAsn1Node(bytes, cursor);
    children.push(node);
    cursor = node.nextOffset;
  }
  return children;
}

function parseAsn1Time(bytes: Uint8Array, node: Asn1Node): Date | undefined {
  const str = new TextDecoder().decode(
    bytes.slice(node.contentStart, node.contentEnd)
  );
  // UTCTime: YYMMDDHHMMSSZ, GeneralizedTime: YYYYMMDDHHMMSSZ
  if (node.tag === 0x17 && str.length >= 12) {
    const yy = Number(str.slice(0, 2));
    const year = yy >= 50 ? 1900 + yy : 2000 + yy;
    return new Date(
      Date.UTC(
        year,
        Number(str.slice(2, 4)) - 1,
        Number(str.slice(4, 6)),
        Number(str.slice(6, 8)),
        Number(str.slice(8, 10)),
        Number(str.slice(10, 12))
      )
    );
  }
  if (node.tag === 0x18 && str.length >= 14) {
    return new Date(
      Date.UTC(
        Number(str.slice(0, 4)),
        Number(str.slice(4, 6)) - 1,
        Number(str.slice(6, 8)),
        Number(str.slice(8, 10)),
        Number(str.slice(10, 12)),
        Number(str.slice(12, 14))
      )
    );
  }
  return undefined;
}

function parseDistinguishedName(bytes: Uint8Array, node: Asn1Node): string {
  const rdns = readAsn1Children(bytes, node.contentStart, node.contentEnd);
  const parts: string[] = [];
  for (const rdn of rdns) {
    const attrs = readAsn1Children(bytes, rdn.contentStart, rdn.contentEnd);
    for (const attr of attrs) {
      const pair = readAsn1Children(bytes, attr.contentStart, attr.contentEnd);
      if (pair.length >= 2) {
        const oidBytes = bytes.slice(pair[0].contentStart, pair[0].contentEnd);
        const val = new TextDecoder().decode(
          bytes.slice(pair[1].contentStart, pair[1].contentEnd)
        );
        // Common OIDs under 2.5.4.* (0x55, 0x04, X)
        let label = "ATTR";
        if (oidBytes.length === 3 && oidBytes[0] === 0x55 && oidBytes[1] === 0x04) {
          if (oidBytes[2] === 3) label = "CN";
          else if (oidBytes[2] === 6) label = "C";
          else if (oidBytes[2] === 7) label = "L";
          else if (oidBytes[2] === 8) label = "ST";
          else if (oidBytes[2] === 10) label = "O";
          else if (oidBytes[2] === 11) label = "OU";
        }
        parts.push(`${label}=${val}`);
      }
    }
  }
  return parts.join(", ");
}

export function decodePemCertificate(pem: string): PemCertResult {
  const match = pem.match(
    /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/
  );
  if (!match) {
    return {
      valid: false,
      error: "No valid -----BEGIN CERTIFICATE----- PEM block found",
      sans: [],
    };
  }

  try {
    const b64 = match[1].replace(/\s+/g, "");
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

    const root = readAsn1Node(bytes, 0);
    const certChildren = readAsn1Children(bytes, root.contentStart, root.contentEnd);
    const tbs = certChildren[0];
    const tbsFields = readAsn1Children(bytes, tbs.contentStart, tbs.contentEnd);

    // Optional explicit [0] version tag
    let idx = 0;
    if (tbsFields[0]?.tag === 0xa0) idx = 1;

    const serialNode = tbsFields[idx];
    const serialHex = Array.from(
      bytes.slice(serialNode.contentStart, serialNode.contentEnd)
    )
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(":");

    const issuerNode = tbsFields[idx + 2];
    const validityNode = tbsFields[idx + 3];
    const subjectNode = tbsFields[idx + 4];

    const issuer = parseDistinguishedName(bytes, issuerNode);
    const subject = parseDistinguishedName(bytes, subjectNode);

    const validityChildren = readAsn1Children(
      bytes,
      validityNode.contentStart,
      validityNode.contentEnd
    );
    const notBefore = validityChildren[0]
      ? parseAsn1Time(bytes, validityChildren[0])
      : undefined;
    const notAfter = validityChildren[1]
      ? parseAsn1Time(bytes, validityChildren[1])
      : undefined;

    const daysRemaining = notAfter
      ? Math.ceil((notAfter.getTime() - Date.now()) / 86_400_000)
      : undefined;
    const isExpired = notAfter ? notAfter.getTime() < Date.now() : false;

    // Scan extensions [3] for SANs (OID 2.5.29.17 -> 55 1d 11)
    const sans: string[] = [];
    for (const f of tbsFields) {
      if (f.tag === 0xa3) {
        const extSeq = readAsn1Children(bytes, f.contentStart, f.contentEnd)[0];
        if (!extSeq) continue;
        const exts = readAsn1Children(bytes, extSeq.contentStart, extSeq.contentEnd);
        for (const ext of exts) {
          const parts = readAsn1Children(bytes, ext.contentStart, ext.contentEnd);
          const oid = bytes.slice(parts[0].contentStart, parts[0].contentEnd);
          if (oid.length === 3 && oid[0] === 0x55 && oid[1] === 0x1d && oid[2] === 0x11) {
            const oct = parts[parts.length - 1];
            const sanSeq = readAsn1Node(bytes, oct.contentStart);
            const names = readAsn1Children(bytes, sanSeq.contentStart, sanSeq.contentEnd);
            for (const n of names) {
              // dNSName [2] = 0x82
              if (n.tag === 0x82) {
                sans.push(
                  new TextDecoder().decode(bytes.slice(n.contentStart, n.contentEnd))
                );
              }
            }
          }
        }
      }
    }

    return {
      valid: true,
      subject,
      issuer,
      notBefore,
      notAfter,
      daysRemaining,
      isExpired,
      sans,
      serialHex,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Failed to parse X.509 certificate",
      sans: [],
    };
  }
}

export async function verifyHmacJwt(
  token: string,
  secret: string
): Promise<"valid" | "invalid" | "unsupported"> {
  const parts = token.trim().split(".");
  if (parts.length !== 3 || !secret) return "invalid";

  try {
    const header = JSON.parse(decodeBase64UrlUtf8(parts[0])) as { alg?: string };
    const algMap: Record<string, string> = {
      HS256: "SHA-256",
      HS384: "SHA-384",
      HS512: "SHA-512",
    };
    const hash = header.alg ? algMap[header.alg] : undefined;
    if (!hash) return "unsupported";

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash },
      false,
      ["verify"]
    );

    const sigStr = parts[2];
    const padded =
      sigStr.replace(/-/g, "+").replace(/_/g, "/") +
      "===".slice((sigStr.length + 3) % 4);
    const bin = atob(padded);
    const sigBytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) sigBytes[i] = bin.charCodeAt(i);

    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    );
    return ok ? "valid" : "invalid";
  } catch {
    return "invalid";
  }
}
