"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Dices,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Lock,
  ShieldCheck,
  ExternalLink,
  RefreshCw,
  QrCode,
} from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import {
  encodeStatelessEnvelope,
  encryptSecret,
  type SecretFormat,
} from "@/lib/crypto/secret";
import {
  envToAzKeyVaultCli,
  envToGhSecretCli,
  envToK8sSecretYaml,
} from "@/lib/crypto/envExport";
import { cn } from "@/lib/utils";

const FORMAT_PRESETS: {
  id: SecretFormat;
  label: string;
  placeholder: string;
  sample: string;
}[] = [
  {
    id: "env",
    label: ".env File",
    placeholder: "DATABASE_URL=postgres://...\nSTRIPE_SECRET_KEY=sk_live_...",
    sample: `DATABASE_URL=postgres://app:s3cr3t@db.internal:5432/prod
REDIS_URL=redis://:pass@cache.internal:6379
JWT_SECRET=9f8e7d6c5b4a3f2e1d0c
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE`,
  },
  {
    id: "kubeconfig",
    label: "kubeconfig",
    placeholder: "apiVersion: v1\nkind: Config\nclusters: ...",
    sample: `apiVersion: v1
kind: Config
clusters:
- cluster:
    server: https://k8s-prod.internal:6443
  name: prod-cluster
users:
- name: deploy-bot
  user:
    token: eyJhbGciOiJSUzI1NiIsImtpZCI6IjEyMyJ9`,
  },
  {
    id: "ssh",
    label: "SSH Private Key",
    placeholder: "-----BEGIN OPENSSH PRIVATE KEY-----\n...",
    sample: `-----BEGIN OPENSSH PRIVATE KEY-----
b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW
QyNTUxOQAAACBExampleDemoKeyMaterialOnlyDoNotUseInProd1234567890
-----END OPENSSH PRIVATE KEY-----`,
  },
  {
    id: "generic",
    label: "Generic Secret",
    placeholder: "Paste any API token, certificate, or password...",
    sample: `prod-db-root-password: X9#kL2$mP8!qZ4@v`,
  },
];

const TTL_OPTIONS = [
  { label: "15 minutes", value: 900 },
  { label: "1 hour", value: 3600 },
  { label: "24 hours", value: 86400 },
  { label: "7 days", value: 604800 },
];

export function SecretSharer() {
  const [format, setFormat] = useState<SecretFormat>("env");
  const [plaintext, setPlaintext] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [ttlSeconds, setTtlSeconds] = useState(3600);
  const [maxViews, setMaxViews] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [copiedPassphrase, setCopiedPassphrase] = useState(false);
  const [usedPassphrase, setUsedPassphrase] = useState(false);
  const [statelessNotice, setStatelessNotice] = useState(false);
  const [envExportMode, setEnvExportMode] = useState<
    "none" | "k8s" | "gh" | "az"
  >("none");

  const generateRandomPassphrase = () => {
    const charset =
      "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    let out = "";
    for (let i = 0; i < bytes.length; i++) {
      out += charset[bytes[i] % charset.length];
    }
    setPassphrase(out);
    setShowPassphrase(true);
  };

  const handleCopyPassphrase = async () => {
    if (!passphrase) return;
    await navigator.clipboard.writeText(passphrase);
    setCopiedPassphrase(true);
    setTimeout(() => setCopiedPassphrase(false), 1800);
  };

  useEffect(() => {
    if (!shareUrl) {
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(shareUrl, { width: 168, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [shareUrl]);

  const activePreset = FORMAT_PRESETS.find((p) => p.id === format)!;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plaintext.trim()) {
      setError("Please enter a secret to encrypt.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { payload, urlKey } = await encryptSecret(
        plaintext,
        format,
        passphrase
      );

      const res = await fetch("/api/secrets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload, ttlSeconds, maxViews }),
      });

      const data = (await res.json()) as {
        id?: string;
        backend?: "upstash" | "memory";
        serverless?: boolean;
        error?: string;
      };
      if (!res.ok || !data.id) {
        throw new Error(data.error || "Failed to create secret link");
      }

      const origin = window.location.origin;
      const isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
      const useStateless =
        data.backend === "memory" && (Boolean(data.serverless) || !isLocalhost);

      setUsedPassphrase(Boolean(passphrase.trim()));
      setStatelessNotice(useStateless);
      if (useStateless) {
        const envelope = encodeStatelessEnvelope(
          payload,
          Date.now() + ttlSeconds * 1000,
          urlKey
        );
        setShareUrl(`${origin}/s/local#${envelope}`);
      } else {
        setShareUrl(`${origin}/s/${data.id}#${urlKey}`);
      }
      setPlaintext("");
      setPassphrase("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Encryption failed");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Zero-Knowledge .env &amp; Secret Sharer
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Encrypted in your browser with AES-256-GCM. The decryption key lives in the URL{" "}
            <code className="text-emerald-400">#fragment</code> and is never sent to the server.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPlaintext(activePreset.sample)}
          className="self-start sm:self-auto px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
        >
          Load {activePreset.label} Sample
        </button>
      </div>

      {shareUrl ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                {maxViews === 0 ? "Encrypted Share Link Ready" : "One-Time Burn Link Ready"}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {maxViews === 0 ? (
                  <>
                    Anyone with this link can decrypt the secret until the{" "}
                    <strong className="text-zinc-200">mandatory expiry</strong> runs out.
                  </>
                ) : (
                  <>
                    Anyone with this link can view and decrypt the secret{" "}
                    <strong className="text-zinc-200">{maxViews} time{maxViews > 1 ? "s" : ""}</strong>{" "}
                    before it is permanently destroyed.
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              aria-label="Shareable secret URL"
              className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-mono text-emerald-300 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Link
                </>
              )}
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Test
            </a>
            {qrDataUrl && (
              <button
                type="button"
                onClick={() => setShowQr((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs transition-colors cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                {showQr ? "Hide QR" : "QR"}
              </button>
            )}
          </div>

          {statelessNotice && (
            <div className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-300">
              Self-contained AES-256-GCM link active (no Redis configured on server): expiry is enforced; server-side burn-after-reading requires Upstash/Vercel KV env vars.
            </div>
          )}

          {usedPassphrase && (
            <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              Tip: Share the passphrase over a separate channel (e.g., SMS/Signal) rather than in the same message as the link.
            </div>
          )}

          {showQr && qrDataUrl && (
            <div className="inline-flex flex-col items-center gap-1.5 p-3 rounded-xl bg-white border border-zinc-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="Secret link QR code" className="w-36 h-36" />
              <span className="text-[10px] text-zinc-600 font-medium">
                Scan on mobile device
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setShareUrl(null);
              setQrDataUrl(null);
              setShowQr(false);
            }}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Share another secret
          </button>
        </div>
      ) : (
        <form onSubmit={handleCreate} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-1.5">
            <CodeEditor
              label={`Secret Payload (${activePreset.label})`}
              value={plaintext}
              onChange={setPlaintext}
              placeholder={activePreset.placeholder}
              minHeight="h-[380px]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 px-1">
              <span>{plaintext ? `${plaintext.split(/\r?\n/).length} line(s)` : "Empty"}</span>
              {format === "env" && plaintext.trim() && (
                <div className="flex flex-wrap items-center gap-1.5 font-sans">
                  <span className="text-zinc-400">Local Convert:</span>
                  {(
                    [
                      { id: "k8s", label: "K8s Secret YAML" },
                      { id: "gh", label: "gh secret set" },
                      { id: "az", label: "az keyvault" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setEnvExportMode((cur) => (cur === m.id ? "none" : m.id))
                      }
                      className={cn(
                        "px-2 py-0.5 rounded border text-[11px] font-medium cursor-pointer",
                        envExportMode === m.id
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}
              <span>{(new Blob([plaintext]).size / 1024).toFixed(1)} KB / 100 KB max</span>
            </div>
            {format === "env" && envExportMode !== "none" && plaintext.trim() && (
              <CodeEditor
                label={
                  envExportMode === "k8s"
                    ? "Kubernetes Secret (base64 encoded locally)"
                    : envExportMode === "gh"
                    ? "GitHub CLI Secret Commands"
                    : "Azure Key Vault CLI Commands"
                }
                value={
                  envExportMode === "k8s"
                    ? envToK8sSecretYaml(plaintext)
                    : envExportMode === "gh"
                    ? envToGhSecretCli(plaintext)
                    : envToAzKeyVaultCli(plaintext)
                }
                readOnly
                minHeight="h-[190px]"
                downloadFilename={
                  envExportMode === "k8s"
                    ? "secret.yaml"
                    : envExportMode === "gh"
                    ? "gh-secrets.sh"
                    : "az-kv-secrets.sh"
                }
              />
            )}
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-2">
                  Secret Format
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {FORMAT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setFormat(p.id)}
                      className={cn(
                        "px-2.5 py-2 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer",
                        format === p.id
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                          : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200"
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="ttl-select"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Auto-Expire After
                </label>
                <select
                  id="ttl-select"
                  value={ttlSeconds}
                  onChange={(e) => setTtlSeconds(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                >
                  {TTL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="views-select"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Burn After Views
                </label>
                <select
                  id="views-select"
                  value={maxViews}
                  onChange={(e) => setMaxViews(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                >
                  <option value={1}>1 view (burn immediately)</option>
                  <option value={3}>3 views (small squad)</option>
                  <option value={5}>5 views (on-call team)</option>
                  <option value={0}>No burn (until expiry)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="passphrase-input"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Optional Passphrase (PBKDF2)
                  </label>
                  <button
                    type="button"
                    onClick={generateRandomPassphrase}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 hover:text-emerald-200 cursor-pointer"
                    title="Generate strong random passphrase"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    Generate
                  </button>
                </div>
                <div className="relative flex items-center">
                  <KeyRound className="w-3.5 h-3.5 text-zinc-500 absolute left-3" />
                  <input
                    id="passphrase-input"
                    type={showPassphrase ? "text" : "password"}
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="Leave blank for key-only link"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-8 pr-16 py-2 text-xs font-mono text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50"
                  />
                  <div className="absolute right-1.5 flex items-center gap-0.5">
                    {passphrase && (
                      <button
                        type="button"
                        onClick={handleCopyPassphrase}
                        className="p-1 text-zinc-400 hover:text-zinc-200 rounded cursor-pointer"
                        title="Copy passphrase"
                      >
                        {copiedPassphrase ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPassphrase((v) => !v)}
                      className="p-1 text-zinc-400 hover:text-zinc-200 rounded cursor-pointer"
                      title={showPassphrase ? "Hide passphrase" : "Show passphrase"}
                    >
                      {showPassphrase ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {error}
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                {loading ? "Encrypting locally..." : "Encrypt & Generate Burn Link"}
              </button>
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
                <Flame className="w-3 h-3 text-amber-400" />
                <span>
                  {maxViews === 0
                    ? "Auto-expires at TTL (no view burn)"
                    : `Burned atomically after ${maxViews} view${maxViews > 1 ? "s" : ""}`}
                </span>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
