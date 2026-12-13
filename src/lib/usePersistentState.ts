"use client";

import { useEffect, useState } from "react";
import { decodeShared } from "@/lib/share";

/**
 * String state that is restored from a shared link (#s=key:...) or from
 * localStorage, and auto-saved on change. Only use inside components that are
 * rendered after hydration (all tools are).
 */
export function usePersistentState(key: string, initial: string) {
  const [value, setValue] = useState<string>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const shared = decodeShared(key, window.location.hash);
      if (shared !== null) return shared;
      const saved = window.localStorage.getItem(`devops-beat:${key}`);
      if (saved !== null) return saved;
    } catch {
      // ignore storage/decoding errors
    }
    return initial;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(`devops-beat:${key}`, value);
    } catch {
      // ignore quota errors
    }
  }, [key, value]);

  return [value, setValue] as const;
}
