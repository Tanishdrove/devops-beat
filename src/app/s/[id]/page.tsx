"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Lock,
  ShieldAlert,
  Terminal,
  ArrowLeft,
} from "lucide-react";
import {
  decodeStatelessEnvelope,
  decryptSecret,
  type EncryptedPayload,
} from "@/lib/crypto/secret";
import { CodeEditor } from "@/components/CodeEditor";
import { ThemeToggle } from "@/components/ThemeToggle";

function SecretViewContent() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [status, setStatus] = useState<
    "checking" | "ready" | "passphrase" | "decrypted" | "burned" | "error"
  >("checking");
  const [hasPassphrase, setHasPassphrase] = useState(false);
  const [passphrase, setPassphrase] = useState("");
  const [payload, setPayload] = useState<EncryptedPayload | null>(null);
  const [plaintext, setPlaintext] = useState("");
  const [format, setFormat] = useState<string>("generic");
  const [errorMsg, setErrorMsg] = useState("");
  const [maskEnv, setMaskEnv] = useState(true);
  const [copiedExport, setCopiedExport] = useState(false);
  const [remainingViews, setRemainingViews] = useState<number>(0);
  const [unlimited, setUnlimited] = useState<boolean>(false);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [statelessKey, setStatelessKey] = useState<string | null>(null);

  useEffect(() => {
    if (!expiresAt) return;
    const update = () => {
      const diffSec = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      if (diffSec === 0) {
        setTimeLeft("Expired");
        return;
      }
      const d = Math.floor(diffSec / 86400);
      const h = Math.floor((diffSec % 86400) / 3600);
      const m = Math.floor((diffSec % 3600) / 60);
      const s = diffSec % 60;
      setTimeLeft(
        d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m ${s}s`
      );
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  useEffect(() => {
    if (!id) return;
    if (id === "local") {
      const env = decodeStatelessEnvelope(window.location.hash);
      requestAnimationFrame(() => {
        if (!env || env.expiresAt <= Date.now()) {
          setStatus("burned");
          return;
        }
        setPayload(env.payload);
        setStatelessKey(env.urlKey);
        setHasPassphrase(Boolean(env.payload.hasPassphrase));
        setUnlimited(true);
        setExpiresAt(env.expiresAt);
        setFormat(env.payload.format);
        setStatus("ready");
      });
      return;
    }
    fetch(`/api/secrets/${id}`)
      .then(async (res) => {
        if (!res.ok) {
          setStatus("burned");
          return;
        }
        const data = (await res.json()) as {
          exists: boolean;
          hasPassphrase?: boolean;
          format?: string;
          unlimited?: boolean;
          expiresAt?: number;
        };
        if (!data.exists) {
          setStatus("burned");
        } else {
          setHasPassphrase(Boolean(data.hasPassphrase));
          setUnlimited(Boolean(data.unlimited));
          if (data.expiresAt) setExpiresAt(data.expiresAt);
          if (data.format) setFormat(data.format);
          setStatus("ready");
        }
      })
      .catch(() => setStatus("burned"));
  }, [id]);

  const handleRevealAndBurn = async () => {
    if (id === "local") {
      if (!payload || !statelessKey || (expiresAt && expiresAt <= Date.now())) {
        setStatus("burned");
        return;
      }
      if (payload.hasPassphrase) {
        setStatus("passphrase");
        return;
      }
      try {
        const text = await decryptSecret(payload, statelessKey);
        setPlaintext(text);
        setStatus("decrypted");
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Decryption failed.");
        setStatus("error");
      }
      return;
    }

    const urlKey = window.location.hash.replace(/^#/, "");
    if (!urlKey) {
      setErrorMsg("Missing decryption key in URL fragment (#...).");
      setStatus("error");
      return;
    }

    try {
      const res = await fetch(`/api/secrets/${id}`, { method: "POST" });
      if (!res.ok) {
        setStatus("burned");
        return;
      }
      const data = (await res.json()) as {
        payload: EncryptedPayload;
        remainingViews?: number;
        unlimited?: boolean;
      };
      setPayload(data.payload);
      setFormat(data.payload.format);
      setRemainingViews(data.remainingViews ?? 0);
      setUnlimited(Boolean(data.unlimited));

      if (data.payload.hasPassphrase) {
        setStatus("passphrase");
        return;
      }

      const text = await decryptSecret(data.payload, urlKey);
      setPlaintext(text);
      setStatus("decrypted");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Decryption failed.");
      setStatus("error");
    }
  };

  const handlePassphraseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload) return;
    const urlKey = statelessKey ?? window.location.hash.replace(/^#/, "");
    try {
      const text = await decryptSecret(payload, urlKey, passphrase);
      setPlaintext(text);
      setStatus("decrypted");
      setErrorMsg("");
    } catch {
      setErrorMsg("Incorrect passphrase. Please try again.");
    }
  };

  const envLines =
    format === "env"
      ? plaintext
          .split(/\r?\n/)
          .filter((l) => l.trim() && !l.trim().startsWith("#"))
          .map((l) => {
            const idx = l.indexOf("=");
            return idx > -1
              ? { key: l.slice(0, idx), val: l.slice(idx + 1) }
              : { key: l, val: "" };
          })
      : [];

  const handleCopyExports = async () => {
    const exportsText = envLines
      .map((item) => `export ${item.key}=${item.val}`)
      .join("\n");
    await navigator.clipboard.writeText(exportsText);
    setCopiedExport(true);
    setTimeout(() => setCopiedExport(false), 1800);
  };

  return (
    <div className="min-h-screen bg-transparent text-zinc-100 flex flex-col">
      <header className="border-b border-zinc-800/90 bg-zinc-950/90 px-4 sm:px-6 h-14 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-100 hover:text-emerald-300 transition-colors"
        >
          <Terminal className="w-4 h-4 text-emerald-400" />
          DevOps Beat
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Open Workbench
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-5">
          {status === "checking" && (
            <p className="text-sm text-zinc-400 text-center py-8">
              Checking secret status...
            </p>
          )}

          {status === "burned" && (
            <div className="text-center py-6 space-y-3">
              <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
              <h1 className="text-lg font-semibold">Secret Not Available</h1>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                This secret has already been viewed and burned, expired, or never existed.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100"
              >
                Create a new secret
              </Link>
            </div>
          )}

          {status === "ready" && (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
                <Flame className="w-6 h-6 text-amber-400" />
              </div>
              <div className="space-y-1">
                <h1 className="text-lg font-semibold">
                  You received an encrypted {format.toUpperCase()} secret
                </h1>
                <p className="text-xs text-zinc-400 max-w-md mx-auto">
                  {unlimited ? (
                    <>
                      Clicking reveal will decrypt this secret locally in your browser (it remains available until its mandatory expiry).
                    </>
                  ) : (
                    <>
                      Clicking reveal will fetch the ciphertext,{" "}
                      <strong className="text-zinc-200">
                        permanently burn it from the server
                      </strong>
                      , and decrypt it locally in your browser.
                    </>
                  )}
                  {hasPassphrase ? " A passphrase is required." : ""}
                </p>
                {timeLeft && (
                  <p className="text-[11px] font-mono text-zinc-500">
                    Expires in: <span className="text-zinc-300">{timeLeft}</span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleRevealAndBurn}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                {unlimited ? "Reveal Secret" : "Reveal & Burn Secret"}
              </button>
            </div>
          )}

          {status === "passphrase" && (
            <form onSubmit={handlePassphraseSubmit} className="space-y-4">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-emerald-400" />
                <div>
                  <h1 className="text-sm font-semibold">Passphrase Required</h1>
                  <p className="text-xs text-zinc-400">
                    The secret has been burned from the server and is held in memory here. Enter the passphrase to decrypt.
                  </p>
                </div>
              </div>
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Enter passphrase..."
                autoFocus
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
              />
              {errorMsg && (
                <p className="text-xs text-rose-400">{errorMsg}</p>
              )}
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs cursor-pointer"
              >
                Decrypt Locally
              </button>
            </form>
          )}

          {status === "decrypted" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    {unlimited
                      ? "No burn limit (expires at TTL)"
                      : remainingViews > 0
                      ? `${remainingViews} view${remainingViews > 1 ? "s" : ""} remaining`
                      : "Burned from server"}
                  </span>
                  <span className="text-xs text-zinc-400 uppercase font-mono">
                    {format}
                  </span>
                </div>

                {format === "env" && envLines.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMaskEnv((m) => !m)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                    >
                      {maskEnv ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          Reveal Values
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          Mask Values
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyExports}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-xs text-emerald-300 hover:bg-zinc-800 cursor-pointer"
                    >
                      {copiedExport ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied export
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy as export
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {format === "env" && envLines.length > 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 divide-y divide-zinc-800/70 overflow-hidden">
                  {envLines.map((item, idx) => (
                    <div
                      key={idx}
                      className="px-3.5 py-2 flex items-center justify-between gap-4 font-mono text-xs"
                    >
                      <span className="text-emerald-300 shrink-0">{item.key}</span>
                      <span className="text-zinc-300 truncate">
                        {maskEnv ? "••••••••••••" : item.val}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              <CodeEditor
                label="Decrypted Secret"
                value={plaintext}
                readOnly
                minHeight="h-[240px]"
              />
            </div>
          )}

          {status === "error" && (
            <div className="text-center py-6 space-y-2">
              <ShieldAlert className="w-8 h-8 text-rose-400 mx-auto" />
              <p className="text-sm font-medium text-rose-300">Decryption Error</p>
              <p className="text-xs text-zinc-400">{errorMsg}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function SecretViewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
          Loading secret view...
        </div>
      }
    >
      <SecretViewContent />
    </Suspense>
  );
}
