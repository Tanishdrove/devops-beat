import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { saveSecret } from "@/lib/store/secretStore";
import type { EncryptedPayload } from "@/lib/crypto/secret";

const ALLOWED_TTLS = new Set([900, 3600, 86400, 604800]); // 15m, 1h, 24h, 7d
const ALLOWED_VIEWS = new Set([1, 3, 5]);

export async function POST(req: Request) {
  try {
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

    return NextResponse.json({ id, ttlSeconds, maxViews, backend }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to store secret" },
      { status: 500 }
    );
  }
}
