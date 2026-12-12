import type { EncryptedPayload } from "@/lib/crypto/secret";

export interface StoredSecretRecord {
  payload: EncryptedPayload;
  createdAt: number;
  expiresAt: number;
  remainingViews: number;
}

interface MemoryEntry {
  record: StoredSecretRecord;
}

const globalForStore = globalThis as unknown as {
  __devopsBeatSecretStore?: Map<string, MemoryEntry>;
};

const memoryStore =
  globalForStore.__devopsBeatSecretStore ??
  (globalForStore.__devopsBeatSecretStore = new Map<string, MemoryEntry>());

function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/$/, ""), token };
  }
  return null;
}

export async function saveSecret(
  id: string,
  record: StoredSecretRecord,
  ttlSeconds: number
): Promise<"upstash" | "memory"> {
  const upstash = getUpstashConfig();
  if (upstash) {
    const res = await fetch(`${upstash.url}/set/secret:${id}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${upstash.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        value: JSON.stringify(record),
        ex: ttlSeconds,
      }),
    });
    if (!res.ok) {
      // Fallback to pipeline format supported by all Upstash REST versions
      const pipeRes = await fetch(`${upstash.url}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${upstash.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["SET", `secret:${id}`, JSON.stringify(record), "EX", ttlSeconds]),
      });
      if (!pipeRes.ok) {
        throw new Error("Failed to persist secret to Upstash Redis");
      }
    }
    return "upstash";
  }

  // In-memory TTL fallback for zero-config local/single-instance runs
  const now = Date.now();
  for (const [k, v] of memoryStore.entries()) {
    if (v.record.expiresAt <= now) {
      memoryStore.delete(k);
    }
  }
  memoryStore.set(id, { record });
  return "memory";
}

export async function peekSecretMetadata(
  id: string
): Promise<{
  exists: boolean;
  hasPassphrase?: boolean;
  expiresAt?: number;
  format?: string;
  unlimited?: boolean;
}> {
  const upstash = getUpstashConfig();
  if (upstash) {
    const res = await fetch(`${upstash.url}/get/secret:${id}`, {
      headers: { Authorization: `Bearer ${upstash.token}` },
      cache: "no-store",
    });
    if (!res.ok) return { exists: false };
    const data = (await res.json()) as { result: string | null };
    if (!data.result) return { exists: false };
    const parsed = JSON.parse(data.result) as StoredSecretRecord;
    return {
      exists: true,
      hasPassphrase: parsed.payload.hasPassphrase,
      expiresAt: parsed.expiresAt,
      format: parsed.payload.format,
      unlimited: parsed.remainingViews === 0,
    };
  }

  const entry = memoryStore.get(id);
  if (!entry || entry.record.expiresAt <= Date.now()) {
    if (entry) memoryStore.delete(id);
    return { exists: false };
  }
  return {
    exists: true,
    hasPassphrase: entry.record.payload.hasPassphrase,
    expiresAt: entry.record.expiresAt,
    format: entry.record.payload.format,
    unlimited: entry.record.remainingViews === 0,
  };
}

export async function burnAndGetSecret(
  id: string
): Promise<StoredSecretRecord | null> {
  const upstash = getUpstashConfig();
  if (upstash) {
    const res = await fetch(`${upstash.url}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${upstash.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["GETDEL", `secret:${id}`]),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result: string | null };
    if (!data.result) return null;
    const record = JSON.parse(data.result) as StoredSecretRecord;
    const ttlLeft = Math.max(1, Math.floor((record.expiresAt - Date.now()) / 1000));
    // 0 means unlimited views until mandatory TTL expires
    if (record.remainingViews === 0) {
      if (ttlLeft > 0) await saveSecret(id, record, ttlLeft);
      return record;
    }
    const nextViews = (record.remainingViews ?? 1) - 1;
    if (nextViews > 0 && ttlLeft > 0) {
      const updated = { ...record, remainingViews: nextViews };
      await saveSecret(id, updated, ttlLeft);
      return updated;
    }
    return { ...record, remainingViews: 0 };
  }

  const entry = memoryStore.get(id);
  if (!entry || entry.record.expiresAt <= Date.now()) {
    memoryStore.delete(id);
    return null;
  }
  if (entry.record.remainingViews === 0) {
    return entry.record;
  }
  const nextViews = (entry.record.remainingViews ?? 1) - 1;
  if (nextViews > 0) {
    entry.record.remainingViews = nextViews;
    return entry.record;
  }
  memoryStore.delete(id);
  return { ...entry.record, remainingViews: 0 };
}
