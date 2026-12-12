const ALIASES: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

function parseField(field: string, min: number, max: number): Set<number> {
  const values = new Set<number>();
  const parts = field.split(",");

  for (const part of parts) {
    const stepSplit = part.split("/");
    if (stepSplit.length > 2) throw new Error(`Invalid cron token: ${part}`);
    const rangePart = stepSplit[0];
    const step = stepSplit[1] ? Number(stepSplit[1]) : 1;
    if (!Number.isInteger(step) || step <= 0) {
      throw new Error(`Invalid step value in: ${part}`);
    }

    let start = min;
    let end = max;
    if (rangePart !== "*") {
      if (rangePart.includes("-")) {
        const [a, b] = rangePart.split("-").map(Number);
        if (!Number.isInteger(a) || !Number.isInteger(b) || a < min || b > max || a > b) {
          throw new Error(`Invalid range in: ${part}`);
        }
        start = a;
        end = b;
      } else {
        const single = Number(rangePart);
        if (!Number.isInteger(single) || single < min || single > max) {
          throw new Error(`Value out of range (${min}-${max}): ${part}`);
        }
        start = single;
        end = stepSplit[1] ? max : single;
      }
    }

    for (let v = start; v <= end; v += step) {
      values.add(v);
    }
  }
  return values;
}

export interface CronAnalysis {
  valid: boolean;
  error?: string;
  normalized: string;
  description: string;
  systemdOnCalendar: string;
  nextRuns: Date[];
}

const DOW_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toSystemdField(field: string): string {
  if (field === "*") return "*";
  if (field.startsWith("*/")) return `0/${field.slice(2)}`;
  return field;
}

function toSystemdDow(dow: string): string {
  if (dow === "*") return "";
  const mapNum = (n: string) => DOW_NAMES[Number(n)] ?? n;
  if (dow.includes("-")) {
    const [a, b] = dow.split("-");
    return `${mapNum(a)}..${mapNum(b)} `;
  }
  return `${dow.split(",").map(mapNum).join(",")} `;
}

function describeCron(fields: string[]): string {
  const [min, hour, dom, month, dow] = fields;
  const parts: string[] = [];

  if (min === "*" && hour === "*") parts.push("Every minute");
  else if (min.startsWith("*/") && hour === "*") parts.push(`Every ${min.slice(2)} minutes`);
  else if (hour.startsWith("*/")) parts.push(`At minute ${min}, every ${hour.slice(2)} hours`);
  else if (hour === "*") parts.push(`At minute ${min} of every hour`);
  else parts.push(`At ${hour.padStart(2, "0")}:${min.padStart(2, "0")}`);

  if (dom !== "*") parts.push(`on day ${dom} of the month`);
  if (month !== "*") parts.push(`in month ${month}`);
  if (dow !== "*") parts.push(`on weekday(s) ${dow}`);

  return parts.join(" ");
}

export function analyzeCron(
  expr: string,
  count = 10,
  fromDate = new Date()
): CronAnalysis {
  const trimmed = expr.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Enter a 5-field cron expression",
      normalized: "",
      description: "",
      systemdOnCalendar: "",
      nextRuns: [],
    };
  }

  const normalized = ALIASES[trimmed.toLowerCase()] ?? trimmed;
  const fields = normalized.split(/\s+/);
  if (fields.length !== 5) {
    return {
      valid: false,
      error: `Expected 5 fields (min hour dom month dow), got ${fields.length}`,
      normalized,
      description: "",
      systemdOnCalendar: "",
      nextRuns: [],
    };
  }

  try {
    const mins = parseField(fields[0], 0, 59);
    const hours = parseField(fields[1], 0, 23);
    const doms = parseField(fields[2], 1, 31);
    const months = parseField(fields[3], 1, 12);
    // Normalize 7 -> 0 for Sunday
    const rawDows = parseField(fields[4].replace(/\b7\b/g, "0"), 0, 6);

    const domWild = fields[2] === "*";
    const dowWild = fields[4] === "*";

    const nextRuns: Date[] = [];
    const cursor = new Date(fromDate.getTime());
    cursor.setUTCSeconds(0, 0);
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1);

    // Search up to 366 days of minutes (~527k iterations max, fast exit)
    const maxIterations = 527_040;
    for (let i = 0; i < maxIterations && nextRuns.length < count; i++) {
      const m = cursor.getUTCMonth() + 1;
      if (!months.has(m)) {
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        cursor.setUTCHours(0, 0, 0, 0);
        continue;
      }

      const d = cursor.getUTCDate();
      const w = cursor.getUTCDay();
      const dayMatches =
        domWild && dowWild
          ? true
          : domWild
          ? rawDows.has(w)
          : dowWild
          ? doms.has(d)
          : doms.has(d) || rawDows.has(w);

      if (!dayMatches) {
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        cursor.setUTCHours(0, 0, 0, 0);
        continue;
      }

      const h = cursor.getUTCHours();
      if (!hours.has(h)) {
        cursor.setUTCHours(h + 1, 0, 0, 0);
        continue;
      }

      const minVal = cursor.getUTCMinutes();
      if (mins.has(minVal)) {
        nextRuns.push(new Date(cursor.getTime()));
      }
      cursor.setUTCMinutes(minVal + 1);
    }

    const dowPrefix = toSystemdDow(fields[4]);
    const systemdOnCalendar = `${dowPrefix}*-${toSystemdField(fields[3])}-${toSystemdField(fields[2])} ${toSystemdField(fields[1])}:${toSystemdField(fields[0])}:00`;

    return {
      valid: true,
      normalized,
      description: describeCron(fields),
      systemdOnCalendar,
      nextRuns,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid cron expression",
      normalized,
      description: "",
      systemdOnCalendar: "",
      nextRuns: [],
    };
  }
}
