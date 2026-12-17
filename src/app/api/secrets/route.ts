import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { saveSecret } from "@/lib/store/secretStore";
import type { EncryptedPayload } from "@/lib/crypto/secret";

const ALLOWED_TTLS = new Set([900, 3600, 86400, 604800]); // 15m, 1h, 24h, 7d
const ALLOWED_VIEWS = new Set([0, 1, 3, 5]); // 0 = unlimited until expiry
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;

const globalForRate = globalThis as unknown as {
  __devopsBeatRateLimit?: Map<string, { count: number; resetAt: number }>;
};
const rateStore =
  globalForRate.__devopsBeatRateLimit ??
  (globalForRate.__devopsBeatRateLimit = new Map());

function checkRateLimit(ip: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const entry = rateStore.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfter: 0 };
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  entry.count += 1;
  return { allowed: true, retryAfter: 0 };
}

export async function POST(req: Request) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";
    const rl = checkRateLimit(ip);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait before creating more secrets." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
      );
    }
    const body = (await req.json()) as {
      payload?: EncryptedPayload;
      ttlSeconds?: number;
      maxViews?: number;
    };

    if (!body?.payload?.ciphertext || !body?.payload?.iv) {
      return NextResponse.json(
        { error: "Missing encrypted payload" },
        { status: 400 }
      );
    }

    if (body.payload.ciphertext.length > 150_000) {
      return NextResponse.json(
        { error: "Secret exceeds 100KB size limit" },
        { status: 413 }
      );
    }

    const ttlSeconds = ALLOWED_TTLS.has(Number(body.ttlSeconds))
      ? Number(body.ttlSeconds)
      : 3600;
    const maxViews = ALLOWED_VIEWS.has(Number(body.maxViews))
      ? Number(body.maxViews)
      : 1;

    const id = randomBytes(9).toString("base64url");
    const now = Date.now();
    const backend = await saveSecret(
      id,
      {
        payload: body.payload,
        createdAt: now,
        expiresAt: now + ttlSeconds * 1000,
        remainingViews: maxViews,
      },
      ttlSeconds
    );

    return NextResponse.json(
      {
        id,
        ttlSeconds,
        maxViews,
        backend,
        serverless: Boolean(
          process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
        ),
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to store secret" },
      { status: 500 }
    );
  }
}
