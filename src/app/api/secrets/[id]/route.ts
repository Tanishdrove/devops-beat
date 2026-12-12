import { NextResponse } from "next/server";
import {
  burnAndGetSecret,
  peekSecretMetadata,
} from "@/lib/store/secretStore";

// Safe metadata check (does NOT burn, so Slack/Discord link previews won't destroy the secret)
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const meta = await peekSecretMetadata(id);
  if (!meta.exists) {
    return NextResponse.json({ exists: false }, { status: 404 });
  }
  return NextResponse.json(meta);
}

// Atomic fetch + burn
export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const record = await burnAndGetSecret(id);
  if (!record) {
    return NextResponse.json(
      { error: "Secret not found, already burned, or expired." },
      { status: 404 }
    );
  }
  return NextResponse.json({
    payload: record.payload,
    remainingViews: record.remainingViews,
    unlimited: record.remainingViews === 0,
  });
}
