export interface RegexMatchResult {
  valid: boolean;
  error?: string;
  matches: { match: string; index: number; groups?: Record<string, string> }[];
}

export const REGEX_PRESETS: {
  label: string;
  pattern: string;
  flags: string;
  sampleLog: string;
}[] = [
  {
    label: "Nginx Access Log",
    pattern: String.raw`^(?<ip>\d+\.\d+\.\d+\.\d+) .* "(?<method>GET|POST|PUT|DELETE) (?<path>[^ ]+) .*" (?<status>\d{3})`,
    flags: "gm",
    sampleLog: `10.0.1.24 - - [12/Dec/2026:10:12:04 +0000] "GET /api/health HTTP/1.1" 200 42
203.0.113.9 - - [12/Dec/2026:10:12:09 +0000] "POST /api/secrets HTTP/1.1" 429 68
172.16.0.5 - - [12/Dec/2026:10:12:15 +0000] "GET /s/abc123 HTTP/1.1" 200 1240`,
  },
  {
    label: "IPv4 Addresses",
    pattern: String.raw`\b(?:\d{1,3}\.){3}\d{1,3}\b`,
    flags: "g",
    sampleLog: `Allowed CIDR 10.0.0.0/16, gateway 10.0.0.1, upstream 192.168.100.45:8080`,
  },
  {
    label: "K8s Pod & Error",
    pattern: String.raw`(?<pod>[a-z0-9-]+-[a-z0-9]{5})\s+(?<status>CrashLoopBackOff|OOMKilled|Error)`,
    flags: "g",
    sampleLog: `api-prod-7d9f4b8c9-x2k9p   Running
worker-jobs-5c8b9d-m4n2q   CrashLoopBackOff
redis-cache-0              Running
auth-svc-6f7d8c-p9z1w      OOMKilled`,
  },
  {
    label: "SemVer Tags",
    pattern: String.raw`v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?`,
    flags: "g",
    sampleLog: `Deploying app:v1.14.2-rc1 alongside sidecar:2.0.5`,
  },
];

export function runDevopsRegex(
  pattern: string,
  flags: string,
  text: string
): RegexMatchResult {
  if (!pattern) return { valid: true, matches: [] };
  try {
    const safeFlags = flags.includes("g") ? flags : `${flags}g`;
    const re = new RegExp(pattern, safeFlags);
    const matches: RegexMatchResult["matches"] = [];
    let m: RegExpExecArray | null;
    let guard = 0;
    while ((m = re.exec(text)) !== null && guard < 200) {
      guard++;
      matches.push({
        match: m[0],
        index: m.index,
        groups: m.groups ? { ...m.groups } : undefined,
      });
      if (m[0].length === 0) re.lastIndex++;
    }
    return { valid: true, matches };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid regex",
      matches: [],
    };
  }
}
