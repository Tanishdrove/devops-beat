"use client";

import React, { useMemo, useState } from "react";
import { ServerCog } from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import {
  generateNginxConfig,
  generateSystemdUnit,
} from "@/lib/tools/configGen";
import { cn } from "@/lib/utils";

export function ConfigGenerator() {
  const [mode, setMode] = useState<"nginx" | "systemd">("nginx");

  // Nginx state
  const [domain, setDomain] = useState("api.devops-beat.io");
  const [upstreamPort, setUpstreamPort] = useState(3000);
  const [enableTls, setEnableTls] = useState(true);
  const [enableWebSockets, setEnableWebSockets] = useState(true);
  const [enableSecurityHeaders, setEnableSecurityHeaders] = useState(true);
  const [enableGzip, setEnableGzip] = useState(true);
  const [maxBodyMb, setMaxBodyMb] = useState(10);
  const [rateLimitRps, setRateLimitRps] = useState(20);

  // systemd state
  const [serviceName, setServiceName] = useState("devops-api");
  const [description, setDescription] = useState("DevOps API Service");
  const [user, setUser] = useState("app");
  const [workingDir, setWorkingDir] = useState("/opt/devops-api");
  const [execStart, setExecStart] = useState("/usr/bin/node server.js");
  const [envFile, setEnvFile] = useState("/opt/devops-api/.env");
  const [hardened, setHardened] = useState(true);

  const output = useMemo(() => {
    if (mode === "nginx") {
      return generateNginxConfig({
        domain,
        upstreamPort,
        enableTls,
        enableWebSockets,
        enableSecurityHeaders,
        enableGzip,
        maxBodyMb,
        rateLimitRps,
      });
    }
    return generateSystemdUnit({
      serviceName,
      description,
      user,
      workingDir,
      execStart,
      envFile,
      hardened,
    });
  }, [
    mode,
    domain,
    upstreamPort,
    enableTls,
    enableWebSockets,
    enableSecurityHeaders,
    enableGzip,
    maxBodyMb,
    rateLimitRps,
    serviceName,
    description,
    user,
    workingDir,
    execStart,
    envFile,
    hardened,
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Nginx Reverse-Proxy &amp; systemd Unit Generator
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Generate production-ready Nginx configs (TLS, rate limits, WebSockets) and hardened systemd .service units.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl border border-zinc-800 bg-zinc-900">
          <button
            type="button"
            onClick={() => setMode("nginx")}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer",
              mode === "nginx"
                ? "bg-zinc-800 text-emerald-300"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            Nginx Proxy
          </button>
          <button
            type="button"
            onClick={() => setMode("systemd")}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer",
              mode === "systemd"
                ? "bg-zinc-800 text-sky-300"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            systemd .service
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-zinc-200">
            <ServerCog className="w-4 h-4 text-emerald-400" />
            <span>{mode === "nginx" ? "Nginx Options" : "systemd Options"}</span>
          </div>

          {mode === "nginx" ? (
            <>
              <div>
                <label className="block text-zinc-400 mb-1">Domain</label>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                />
                <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-zinc-400 mb-1">Upstream Port</label>
                  <input
                    type="number"
                    value={upstreamPort}
                    onChange={(e) => setUpstreamPort(Number(e.target.value) || 3000)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                  <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
                <div>
                  <label className="block text-zinc-400 mb-1">Rate Limit (req/s)</label>
                  <input
                    type="number"
                    value={rateLimitRps}
                    onChange={(e) => setRateLimitRps(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                  <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
                <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
              <div>
                <label className="block text-zinc-400 mb-1">EnvironmentFile (optional)</label>
                <input
                  type="text"
                  value={envFile}
                  onChange={(e) => setEnvFile(e.target.value)}
                  placeholder="/opt/app/.env"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableTls}
                  onChange={(e) => setEnableTls(e.target.checked)}
                />
                HTTPS + HTTP→HTTPS Redirect
              </label>
              <div>
                <label className="block text-zinc-400 mb-1">EnvironmentFile (optional)</label>
                <input
                  type="text"
                  value={envFile}
                  onChange={(e) => setEnvFile(e.target.value)}
                  placeholder="/opt/app/.env"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableWebSockets}
                  onChange={(e) => setEnableWebSockets(e.target.checked)}
                />
                WebSocket Upgrade Headers
              </label>
              <div>
                <label className="block text-zinc-400 mb-1">EnvironmentFile (optional)</label>
                <input
                  type="text"
                  value={envFile}
                  onChange={(e) => setEnvFile(e.target.value)}
                  placeholder="/opt/app/.env"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableSecurityHeaders}
                  onChange={(e) => setEnableSecurityHeaders(e.target.checked)}
                />
                Security Headers (X-Frame, nosniff)
              </label>
            </>
          ) : (
            <>
              <div>
                <label className="block text-zinc-400 mb-1">Service Name</label>
                <input
                  type="text"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                />
                <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
              <div>
                <label className="block text-zinc-400 mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100"
                />
                <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-zinc-400 mb-1">User</label>
                  <input
                    type="text"
                    value={user}
                    onChange={(e) => setUser(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                  <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
                <div>
                  <label className="block text-zinc-400 mb-1">WorkingDir</label>
                  <input
                    type="text"
                    value={workingDir}
                    onChange={(e) => setWorkingDir(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                  <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
                <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
              <div>
                <label className="block text-zinc-400 mb-1">ExecStart</label>
                <input
                  type="text"
                  value={execStart}
                  onChange={(e) => setExecStart(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                />
                <div>
                  <label className="block text-zinc-400 mb-1">Max Body (MB)</label>
                  <input
                    type="number"
                    value={maxBodyMb}
                    onChange={(e) => setMaxBodyMb(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={enableGzip}
                  onChange={(e) => setEnableGzip(e.target.checked)}
                />
                Enable Gzip Compression
              </label>
              <div>
                <label className="block text-zinc-400 mb-1">EnvironmentFile (optional)</label>
                <input
                  type="text"
                  value={envFile}
                  onChange={(e) => setEnvFile(e.target.value)}
                  placeholder="/opt/app/.env"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-zinc-100"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={hardened}
                  onChange={(e) => setHardened(e.target.checked)}
                />
                Security Hardening (NoNewPrivileges, ProtectSystem)
              </label>
            </>
          )}
        </div>

        <div className="lg:col-span-2">
          <CodeEditor
            label={mode === "nginx" ? `${domain}.conf` : `${serviceName}.service`}
            value={output}
            readOnly
            minHeight="h-[400px]"
            downloadFilename={
              mode === "nginx" ? `${domain}.conf` : `${serviceName}.service`
            }
          />
        </div>
      </div>
    </div>
  );
}
