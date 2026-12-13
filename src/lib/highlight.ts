export type CodeLanguage =
  | "dockerfile"
  | "yaml"
  | "json"
  | "terraform"
  | "config"
  | "plain";

export interface TokenSpan {
  text: string;
  cls?: string;
}

const DOCKER_KW =
  /^(FROM|RUN|CMD|LABEL|EXPOSE|ENV|ADD|COPY|ENTRYPOINT|VOLUME|USER|WORKDIR|ARG|ONBUILD|STOPSIGNAL|HEALTHCHECK|SHELL|AS)\b/i;

export function detectLanguage(hint?: string): CodeLanguage {
  const h = (hint || "").toLowerCase();
  if (h.includes("dockerfile") || h.includes("dockerignore")) return "dockerfile";
  if (h.endsWith(".yaml") || h.endsWith(".yml") || h.includes("yaml")) return "yaml";
  if (h.endsWith(".json") || h.includes("json")) return "json";
  if (h.endsWith(".tf") || h.includes("terraform") || h.includes("plan"))
    return "terraform";
  if (h.includes("nginx") || h.includes("systemd") || h.includes(".timer") || h.includes(".service"))
    return "config";
  return "plain";
}

function tokenizeWords(segment: string, lang: CodeLanguage): TokenSpan[] {
  const tokens: TokenSpan[] = [];
  const re =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:true|false|null|\d+(?:\.\d+)?)\b)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(segment)) !== null) {
    if (m.index > last) {
      tokens.push({ text: segment.slice(last, m.index) });
    }
    const val = m[0];
    if (val.startsWith('"') || val.startsWith("'")) {
      const isJsonKey =
        lang === "json" && /^\s*:/.test(segment.slice(m.index + val.length));
      tokens.push({
        text: val,
        cls: isJsonKey ? "text-emerald-400" : "text-amber-300",
      });
    } else {
      tokens.push({ text: val, cls: "text-purple-400" });
    }
    last = m.index + val.length;
  }
  if (last < segment.length) {
    tokens.push({ text: segment.slice(last) });
  }
  return tokens;
}

export function highlightLine(line: string, lang: CodeLanguage): TokenSpan[] {
  if (!line) return [{ text: " " }];
  const trimmed = line.trimStart();

  if (trimmed.startsWith("#") || trimmed.startsWith("//")) {
    return [{ text: line, cls: "text-zinc-500 italic" }];
  }

  if (lang === "dockerfile") {
    const indentLen = line.length - trimmed.length;
    const match = trimmed.match(DOCKER_KW);
    if (match) {
      const kwEnd = indentLen + match[0].length;
      return [
        { text: line.slice(0, indentLen) },
        { text: line.slice(indentLen, kwEnd), cls: "text-sky-400 font-semibold" },
        ...tokenizeWords(line.slice(kwEnd), lang),
      ];
    }
  }

  if (lang === "yaml" || lang === "config") {
    const kv = line.match(/^(\s*-?\s*)([A-Za-z0-9_.-]+)(\s*:\s*|\s*=\s*)(.*)$/);
    if (kv) {
      return [
        { text: kv[1] },
        { text: kv[2], cls: "text-emerald-400" },
        { text: kv[3], cls: "text-zinc-400" },
        ...tokenizeWords(kv[4], lang),
      ];
    }
  }

  if (lang === "terraform") {
    const tf = line.match(
      /^(\s*)(resource|data|variable|output|locals|module|provider|terraform)\b(.*)$/
    );
    if (tf) {
      return [
        { text: tf[1] },
        { text: tf[2], cls: "text-sky-400 font-semibold" },
        ...tokenizeWords(tf[3], lang),
      ];
    }
    const tfPlan = line.match(/^(\s*)([+~-])(\s+)(.*)$/);
    if (tfPlan) {
      const signCls =
        tfPlan[2] === "+"
          ? "text-emerald-400 font-bold"
          : tfPlan[2] === "-"
          ? "text-rose-400 font-bold"
          : "text-amber-400 font-bold";
      return [
        { text: tfPlan[1] },
        { text: tfPlan[2], cls: signCls },
        { text: tfPlan[3] },
        ...tokenizeWords(tfPlan[4], lang),
      ];
    }
  }

  return tokenizeWords(line, lang);
}
