"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileBadge,
  KeyRound,
  ShieldAlert,
} from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import {
  decodeJwt,
  decodePemCertificate,
  verifyHmacJwt,
} from "@/lib/tools/certJwt";
import { cn } from "@/lib/utils";

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkZXZvcHMtYm90IiwiaXNzIjoiaHR0cHM6Ly9kZXZvcHMtYmVhdC5sb2NhbCIsImF1ZCI6ImFwaS1zZXJ2ZXIiLCJpYXQiOjE3MzU2ODk2MDAsImV4cCI6MTkyNDk5MTk5OX0.dummy_hmac_sig";

const SAMPLE_PEM = `-----BEGIN CERTIFICATE-----
MIIBtzCCAVugAwIBAgIUO8v4q8V2Y2F0c2FtcGxlMDAxMAoGCCqGSM49BAMCMCox
CzAJBgNVBAYTAlVTMRswGQYDVQQDDBJkZXZvcHMtYmVhdC5sb2NhbDAeFw0yNTAx
MDEwMDAwMDBaFw0zMDAxMDEwMDAwMDBaMCoxCzAJBgNVBAYTAlVTMRswGQYDVQQD
DBJkZXZvcHMtYmVhdC5sb2NhbDBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABLxH
8f7k0m9p4r2t6v8x0z2B4D6F8H0J2L4N6P8R0T2V4X6Z8b0d2f4h6j8l0n2p4r6t
8v0x2z4B6D8F0H2jQjBAMA8GA1UdEwEB/wQFMAMBAf8wHQYDVR0OBBYEFDemoKey
Id1234567890ABCDEFMBAGA1UdEQQZMBeCEmFwaS5kZXZvcHMtYmVhdC5pbzAKBg
yqGSM49BAMCA0gAMEUCIQDemoSig1234567890abcdef1234567890abcdef1234
567890AIgDemoSig0987654321fedcba0987654321fedcba0987654321fedcba
-----END CERTIFICATE-----`;

export function CertJwtDecoder() {
  const [mode, setMode] = useState<"jwt" | "pem">("jwt");
  const [input, setInput] = useState(SAMPLE_JWT);
  const [hmacSecret, setHmacSecret] = useState("");
  const [sigStatus, setSigStatus] = useState<
    "idle" | "valid" | "invalid" | "unsupported"
  >("idle");
  const [copiedPayload, setCopiedPayload] = useState(false);

  const jwtResult = useMemo(
    () => (mode === "jwt" ? decodeJwt(input) : null),
    [mode, input]
  );
  const pemResult = useMemo(
    () => (mode === "pem" ? decodePemCertificate(input) : null),
    [mode, input]
  );

  useEffect(() => {
    if (mode !== "jwt" || !hmacSecret.trim()) {
      requestAnimationFrame(() => setSigStatus("idle"));
      return;
    }
    let cancelled = false;
    verifyHmacJwt(input, hmacSecret).then((res) => {
      if (!cancelled) setSigStatus(res);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, input, hmacSecret]);

  const handleCopyPayload = async () => {
    if (!jwtResult?.payload) return;
    await navigator.clipboard.writeText(
      JSON.stringify(jwtResult.payload, null, 2)
    );
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            X.509 SSL Cert &amp; JWT Decoder
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Inspect Kubernetes/OIDC JWT claims, verify HMAC signatures, and parse X.509 PEM certificates 100% locally.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl border border-zinc-800 bg-zinc-900">
            <button
              type="button"
              onClick={() => {
                setMode("jwt");
                setInput(SAMPLE_JWT);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer",
                mode === "jwt"
                  ? "bg-zinc-800 text-emerald-300"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              <KeyRound className="w-3.5 h-3.5" />
              JWT Token
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("pem");
                setInput(SAMPLE_PEM);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer",
                mode === "pem"
                  ? "bg-zinc-800 text-sky-300"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              <FileBadge className="w-3.5 h-3.5" />
              PEM Certificate
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <CodeEditor
            label={mode === "jwt" ? "JWT Token (eyJ...)" : "X.509 PEM Certificate"}
            value={input}
            onChange={setInput}
            placeholder={
              mode === "jwt"
                ? "Paste any JWT token..."
                : "Paste -----BEGIN CERTIFICATE----- ... -----END CERTIFICATE-----"
            }
            minHeight="h-[430px]"
          />

          {mode === "jwt" && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2">
              <span className="text-[11px] font-medium text-zinc-400 shrink-0">
                Verify HMAC (HS256/384/512):
              </span>
              <input
                type="password"
                value={hmacSecret}
                onChange={(e) => setHmacSecret(e.target.value)}
                placeholder="Optional shared secret..."
                className="flex-1 min-w-[160px] rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-mono text-zinc-200 focus:outline-none"
              />
              {sigStatus === "valid" && (
                <span className="text-[11px] font-medium text-emerald-300">
                  ✓ Signature Valid
                </span>
              )}
              {sigStatus === "invalid" && (
                <span className="text-[11px] font-medium text-rose-400">
                  ✗ Invalid Signature
                </span>
              )}
              {sigStatus === "unsupported" && (
                <span className="text-[11px] text-amber-300">
                  Only HS256/384/512 supported
                </span>
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4 overflow-y-auto h-[472px]">
          {mode === "jwt" && jwtResult && (
            <>
              {!jwtResult.valid ? (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{jwtResult.error}</span>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border",
                        jwtResult.isExpired
                          ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      )}
                    >
                      {jwtResult.isExpired ? (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Expired ({jwtResult.expiresAt?.toLocaleString()})
                        </>
                      ) : jwtResult.expiresAt ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Valid until {jwtResult.expiresAt.toLocaleString()}
                        </>
                      ) : (
                        "No exp claim"
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={handleCopyPayload}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-300 cursor-pointer"
                    >
                      {copiedPayload ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied Claims</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Claims</span>
                        </>
                      )}
                    </button>
                  </div>

                  {jwtResult.warnings.map((w) => (
                    <div
                      key={w}
                      className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300"
                    >
                      {w}
                    </div>
                  ))}

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-zinc-300">
                      Header
                    </div>
                    <pre className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-sky-300 overflow-x-auto">
                      {JSON.stringify(jwtResult.header, null, 2)}
                    </pre>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-zinc-300">
                      Payload Claims
                    </div>
                    <pre className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-emerald-300 overflow-x-auto">
                      {JSON.stringify(jwtResult.payload, null, 2)}
                    </pre>
                  </div>
                </>
              )}
            </>
          )}

          {mode === "pem" && pemResult && (
            <>
              {!pemResult.valid ? (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{pemResult.error}</span>
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <div
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium border",
                      pemResult.isExpired
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    )}
                  >
                    {pemResult.isExpired
                      ? "Certificate Expired"
                      : `Valid (${pemResult.daysRemaining} days remaining)`}
                  </div>

                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 space-y-2 font-mono">
                    <div>
                      <span className="text-zinc-500">Subject: </span>
                      <span className="text-zinc-100">{pemResult.subject || "—"}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500">Issuer: </span>
                      <span className="text-zinc-100">{pemResult.issuer || "—"}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500">Valid From: </span>
                      <span className="text-zinc-200">
                        {pemResult.notBefore?.toUTCString() || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-500">Valid Until: </span>
                      <span className="text-emerald-300">
                        {pemResult.notAfter?.toUTCString() || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-500">Serial: </span>
                      <span className="text-zinc-300">{pemResult.serialHex}</span>
                    </div>
                    {pemResult.sans.length > 0 && (
                      <div>
                        <span className="text-zinc-500">SANs: </span>
                        <span className="text-sky-300">
                          {pemResult.sans.join(", ")}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
