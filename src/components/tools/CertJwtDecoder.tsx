"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, KeyRound, ShieldAlert, FileBadge } from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import { decodeJwt, decodePemCertificate } from "@/lib/tools/certJwt";
import { cn } from "@/lib/utils";

const SAMPLE_JWT =
  "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkZXZvcHMtYm90IiwiaXNzIjoiaHR0cHM6Ly9rdWJlcm5ldGVzLmRlZmF1bHQuc3ZjLmNsdXN0ZXIubG9jYWwiLCJhdWQiOiJhcGktc2VydmVyIiwiaWF0IjoxNzM1Njg5NjAwLCJleHAiOjE5MjQ5OTE5OTl9.signature_placeholder";

export function CertJwtDecoder() {
  const [mode, setMode] = useState<"jwt" | "pem">("jwt");
  const [input, setInput] = useState(SAMPLE_JWT);

  const jwtResult = useMemo(
    () => (mode === "jwt" ? decodeJwt(input) : null),
    [mode, input]
  );
  const pemResult = useMemo(
    () => (mode === "pem" ? decodePemCertificate(input) : null),
    [mode, input]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            X.509 SSL Cert &amp; JWT Decoder
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Inspect Kubernetes/OIDC JWT claims and X.509 PEM certificates 100% locally in your browser.
          </p>
        </div>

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
              setInput("");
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
