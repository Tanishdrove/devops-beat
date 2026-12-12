export type Severity = "critical" | "warning" | "info";

export interface LintFinding {
  id: string;
  line: number;
  severity: Severity;
  category: "Security" | "Caching" | "Image Bloat" | "Best Practice" | "Syntax & Typos";
  title: string;
  description: string;
  suggestion: string;
}

const VALID_INSTRUCTIONS = new Set([
  "FROM",
  "RUN",
  "CMD",
  "LABEL",
  "MAINTAINER",
  "EXPOSE",
  "ENV",
  "ADD",
  "COPY",
  "ENTRYPOINT",
  "VOLUME",
  "USER",
  "WORKDIR",
  "ARG",
  "ONBUILD",
  "STOPSIGNAL",
  "HEALTHCHECK",
  "SHELL",
]);

const TYPO_MAP: Record<string, string> = {
  FRM: "FROM",
  FORM: "FROM",
  RUNN: "RUN",
  COPI: "COPY",
  CPY: "COPY",
  EXPSOE: "EXPOSE",
  EXPSO: "EXPOSE",
  WORKDR: "WORKDIR",
  WORKDIRR: "WORKDIR",
  ENTRIPONT: "ENTRYPOINT",
  ENTRYPONT: "ENTRYPOINT",
  HEALTCHECK: "HEALTHCHECK",
  HELTHCHECK: "HEALTHCHECK",
  MAINTANER: "MAINTAINER",
  VOLUM: "VOLUME",
  USR: "USER",
};

export interface DockerfileAnalysisResult {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  findings: LintFinding[];
  stats: {
    stages: number;
    instructions: number;
    hasNonRootUser: boolean;
    hasHealthcheck: boolean;
  };
}

interface ParsedInstruction {
  line: number;
  instruction: string;
  rawInstruction: string;
  args: string;
  raw: string;
}

function parseDockerfile(input: string): ParsedInstruction[] {
  const rawLines = input.split(/\r?\n/);
  const instructions: ParsedInstruction[] = [];
  let buffer = "";
  let startLine = 1;

  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i].trim();
    if (!buffer && (!trimmed || trimmed.startsWith("#"))) {
      continue;
    }
    if (!buffer) {
      startLine = i + 1;
    }
    if (trimmed.endsWith("\\")) {
      buffer += trimmed.slice(0, -1) + " ";
      continue;
    }
    buffer += trimmed;
    const match = buffer.match(/^([A-Za-z]+)(?:\s+(.*))?$/);
    if (match) {
      instructions.push({
        line: startLine,
        instruction: match[1].toUpperCase(),
        rawInstruction: match[1],
        args: (match[2] ?? "").trim(),
        raw: buffer,
      });
    } else {
      instructions.push({
        line: startLine,
        instruction: "__INVALID__",
        rawInstruction: buffer.split(/\s+/)[0] || buffer,
        args: "",
        raw: buffer,
      });
    }
    buffer = "";
  }
  return instructions;
}

export function analyzeDockerfile(input: string): DockerfileAnalysisResult {
  const instructions = parseDockerfile(input);
  const findings: LintFinding[] = [];

  if (instructions.length === 0) {
    return {
      score: 100,
      grade: "A",
      findings: [],
      stats: {
        stages: 0,
        instructions: 0,
        hasNonRootUser: false,
        hasHealthcheck: false,
      },
    };
  }

  const fromInstructions = instructions.filter((i) => i.instruction === "FROM");
  const stages = fromInstructions.length;
  const userInstructions = instructions.filter((i) => i.instruction === "USER");
  const hasNonRootUser = userInstructions.some(
    (u) => !/^root(:root)?$/i.test(u.args.split(/\s+/)[0])
  );
  const hasHealthcheck = instructions.some(
    (i) => i.instruction === "HEALTHCHECK"
  );

  // 0. Syntax, typos, casing, and structural checks
  if (stages === 0) {
    findings.push({
      id: "missing-from",
      line: 1,
      severity: "critical",
      category: "Syntax & Typos",
      title: "Dockerfile is missing a FROM instruction",
      description: "Every Dockerfile must begin with a `FROM` base image (excluding `ARG` before `FROM`).",
      suggestion: "Add `FROM node:20-alpine` (or your base image) at the top.",
    });
  }

  let seenFrom = false;
  let cmdCountInStage = 0;
  for (const inst of instructions) {
    if (inst.instruction === "FROM") {
      seenFrom = true;
      cmdCountInStage = 0;
    } else if (!seenFrom && inst.instruction !== "ARG" && VALID_INSTRUCTIONS.has(inst.instruction)) {
      findings.push({
        id: "before-from",
        line: inst.line,
        severity: "critical",
        category: "Syntax & Typos",
        title: `${inst.instruction} appears before FROM`,
        description: "Only `ARG` is allowed before the first `FROM` instruction.",
        suggestion: `Move \`${inst.instruction}\` after \`FROM\`.`,
      });
    }

    if (!VALID_INSTRUCTIONS.has(inst.instruction)) {
      const guess = TYPO_MAP[inst.instruction];
      findings.push({
        id: `unknown-inst-${inst.line}`,
        line: inst.line,
        severity: "critical",
        category: "Syntax & Typos",
        title: guess
          ? `Unknown instruction "${inst.rawInstruction}" — did you mean "${guess}"?`
          : `Unknown Dockerfile instruction: "${inst.rawInstruction}"`,
        description: `Docker will fail to build because \`${inst.rawInstruction}\` is not a valid Dockerfile instruction.`,
        suggestion: guess
          ? `Replace \`${inst.rawInstruction}\` with \`${guess}\`.`
          : "Remove this line or use a valid Dockerfile instruction (FROM, RUN, COPY, WORKDIR, CMD).",
      });
      continue;
    }

    if (!inst.args) {
      findings.push({
        id: `missing-args-${inst.line}`,
        line: inst.line,
        severity: "critical",
        category: "Syntax & Typos",
        title: `${inst.instruction} is missing arguments`,
        description: `\`${inst.instruction}\` requires an argument on the same line.`,
        suggestion: `Provide arguments for \`${inst.instruction}\`.`,
      });
      continue;
    }

    if (inst.rawInstruction !== inst.instruction) {
      findings.push({
        id: `lowercase-inst-${inst.line}`,
        line: inst.line,
        severity: "info",
        category: "Syntax & Typos",
        title: `Instruction "${inst.rawInstruction}" should be UPPERCASE`,
        description: "Docker convention uses uppercase instructions to distinguish them from arguments.",
        suggestion: `Change \`${inst.rawInstruction}\` to \`${inst.instruction}\`.`,
      });
    }

    if (inst.instruction === "WORKDIR" && !inst.args.startsWith("/") && !inst.args.startsWith("$")) {
      findings.push({
        id: `relative-workdir-${inst.line}`,
        line: inst.line,
        severity: "warning",
        category: "Best Practice",
        title: `Relative WORKDIR path "${inst.args}"`,
        description: "Relative `WORKDIR` paths depend on previous `WORKDIR` instructions and can be confusing.",
        suggestion: `Use an absolute path like \`WORKDIR /${inst.args}\`.`,
      });
    }

    if (inst.instruction === "CMD") {
      cmdCountInStage++;
      if (cmdCountInStage > 1) {
        findings.push({
          id: `multiple-cmd-${inst.line}`,
          line: inst.line,
          severity: "warning",
          category: "Syntax & Typos",
          title: "Multiple CMD instructions in the same stage",
          description: "Only the last `CMD` instruction in a stage takes effect; earlier ones are silently ignored.",
          suggestion: "Combine commands or remove the earlier `CMD`.",
        });
      }
    }

    // Validate JSON exec-form syntax for CMD/ENTRYPOINT/RUN/VOLUME/SHELL/COPY/ADD
    if (
      ["CMD", "ENTRYPOINT", "RUN", "VOLUME", "SHELL", "COPY", "ADD"].includes(
        inst.instruction
      ) &&
      inst.args.startsWith("[")
    ) {
      let validJsonArray = false;
      try {
        const parsed = JSON.parse(inst.args);
        validJsonArray =
          Array.isArray(parsed) && parsed.every((x) => typeof x === "string");
      } catch {
        validJsonArray = false;
      }
      if (!validJsonArray) {
        findings.push({
          id: `invalid-exec-json-${inst.line}`,
          line: inst.line,
          severity: "critical",
          category: "Syntax & Typos",
          title: `Invalid JSON exec-form syntax in ${inst.instruction}`,
          description: `Exec-form \`${inst.instruction} [...]\` requires a valid JSON array with double quotes and a closing \`]\`.`,
          suggestion: `Check brackets and double quotes, e.g. \`${inst.instruction} ["npm", "start"]\`.`,
        });
      }
    }

    if (inst.instruction === "EXPOSE") {
      for (const token of inst.args.split(/\s+/)) {
        const portStr = token.replace(/\/(tcp|udp)$/i, "");
        const portNum = Number(portStr);
        if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
          findings.push({
            id: `invalid-port-${inst.line}-${token}`,
            line: inst.line,
            severity: "critical",
            category: "Syntax & Typos",
            title: `Invalid EXPOSE port: "${token}"`,
            description: "Ports must be integers between 1 and 65535 (optionally `/tcp` or `/udp`).",
            suggestion: "Use a valid port like `EXPOSE 3000` or `EXPOSE 8080/tcp`.",
          });
        }
      }
    }
  }

  // 1. Check FROM tags (:latest or untagged)
  for (const from of fromInstructions) {
    const imagePart = from.args.split(/\s+AS\s+/i)[0].trim();
    if (imagePart === "scratch") continue;
    if (!imagePart.includes(":") && !imagePart.includes("@sha256:")) {
      findings.push({
        id: "untagged-from",
        line: from.line,
        severity: "warning",
        category: "Best Practice",
        title: "Base image has no explicit version tag",
        description: `\`${imagePart}\` defaults to \`:latest\`, making builds non-reproducible.`,
        suggestion: `Pin a specific version or slim/alpine tag, e.g. \`FROM ${imagePart}:20-alpine\`.`,
      });
    } else if (imagePart.endsWith(":latest")) {
      findings.push({
        id: "latest-tag",
        line: from.line,
        severity: "warning",
        category: "Best Practice",
        title: "Avoid using :latest base image tag",
        description: `\`${imagePart}\` can silently introduce breaking changes across builds.`,
        suggestion: "Pin an immutable version tag or SHA256 digest.",
      });
    }
  }

  // 2. Check layer caching order (COPY . . before dependency install)
  let copiedAllAtLine: number | null = null;
  for (const inst of instructions) {
    if (inst.instruction === "FROM") {
      copiedAllAtLine = null;
      continue;
    }
    if (
      (inst.instruction === "COPY" || inst.instruction === "ADD") &&
      /^\.\s+/.test(inst.args)
    ) {
      if (copiedAllAtLine === null) copiedAllAtLine = inst.line;
    }
    if (
      inst.instruction === "RUN" &&
      copiedAllAtLine !== null &&
      /(npm\s+(ci|install)|pip\s+install|yarn\s+install|pnpm\s+install|go\s+mod\s+download)/i.test(
        inst.args
      )
    ) {
      findings.push({
        id: "cache-busting-copy",
        line: copiedAllAtLine,
        severity: "warning",
        category: "Caching",
        title: "COPY . . before dependency installation busts layer cache",
        description: `Line ${copiedAllAtLine} copies the entire build context before \`RUN\` installs dependencies at line ${inst.line}. Any source code edit invalidates your dependency cache.`,
        suggestion:
          "Copy manifest files first (`COPY package*.json ./` or `COPY requirements.txt ./`), run install, then `COPY . .`.",
      });
      copiedAllAtLine = null;
    }
  }

  // 3. Multi-stage build check
  const hasBuildCommand = instructions.some(
    (i) =>
      i.instruction === "RUN" &&
      /(npm\s+run\s+build|go\s+build|cargo\s+build|mvn\s+package|gradle\s+build|dotnet\s+publish)/i.test(
        i.args
      )
  );
  if (hasBuildCommand && stages < 2) {
    findings.push({
      id: "missing-multistage",
      line: 1,
      severity: "info",
      category: "Image Bloat",
      title: "Consider a multi-stage build to shrink final image size",
      description:
        "A build/compile step was detected in a single-stage Dockerfile. Build toolchains & dev dependencies remain in your production image.",
      suggestion:
        "Use `FROM ... AS builder` for compiling, then `COPY --from=builder` into a minimal `alpine` or `distroless` runtime stage.",
    });
  }

  // 4. Package manager bloat checks & security checks
  for (const inst of instructions) {
    if (inst.instruction === "RUN") {
      if (
        /apt-get\s+install/i.test(inst.args) &&
        !/--no-install-recommends/.test(inst.args)
      ) {
        findings.push({
          id: "apt-recommends",
          line: inst.line,
          severity: "info",
          category: "Image Bloat",
          title: "apt-get install without --no-install-recommends",
          description: "Recommended packages add unnecessary megabytes to your image.",
          suggestion:
            "Use `apt-get install -y --no-install-recommends ... && rm -rf /var/lib/apt/lists/*`.",
        });
      }
      if (
        /apt-get\s+install/i.test(inst.args) &&
        !/\/var\/lib\/apt\/lists\/\*/.test(inst.args)
      ) {
        findings.push({
          id: "apt-cache-clean",
          line: inst.line,
          severity: "warning",
          category: "Image Bloat",
          title: "apt cache not cleaned in same RUN layer",
          description: "Leftover `/var/lib/apt/lists/*` bloats the image layer.",
          suggestion: "Append `&& rm -rf /var/lib/apt/lists/*` to the same `RUN` command.",
        });
      }
      if (/apk\s+add/i.test(inst.args) && !/--no-cache/.test(inst.args)) {
        findings.push({
          id: "apk-no-cache",
          line: inst.line,
          severity: "info",
          category: "Image Bloat",
          title: "apk add without --no-cache",
          description: "Caching APK index files increases Alpine image size.",
          suggestion: "Use `apk add --no-cache <packages>`.",
        });
      }
      if (/pip\s+install/i.test(inst.args) && !/--no-cache-dir/.test(inst.args)) {
        findings.push({
          id: "pip-no-cache",
          line: inst.line,
          severity: "info",
          category: "Image Bloat",
          title: "pip install without --no-cache-dir",
          description: "pip stores wheel caches inside the container layer.",
          suggestion: "Use `pip install --no-cache-dir -r requirements.txt`.",
        });
      }
      if (/(curl|wget).*?\|\s*(sh|bash)/i.test(inst.args)) {
        findings.push({
          id: "curl-pipe-sh",
          line: inst.line,
          severity: "critical",
          category: "Security",
          title: "Piping remote script directly into shell",
          description: "Executing unverified remote scripts via `curl | sh` is a supply-chain risk.",
          suggestion: "Download the artifact, verify its SHA256 checksum, then execute.",
        });
      }
    }

    if (inst.instruction === "ADD" && !/^https?:\/\//i.test(inst.args)) {
      findings.push({
        id: "prefer-copy",
        line: inst.line,
        severity: "info",
        category: "Best Practice",
        title: "Prefer COPY over ADD for local files",
        description: "`ADD` implicitly unpacks archives and has magic URL behavior.",
        suggestion: `Replace \`ADD ${inst.args}\` with \`COPY ${inst.args}\`.`,
      });
    }

    if (
      (inst.instruction === "ENV" || inst.instruction === "ARG") &&
      /(PASSWORD|SECRET|TOKEN|API_KEY|PRIVATE_KEY)\s*=\s*\S+/i.test(inst.args)
    ) {
      findings.push({
        id: "hardcoded-secret",
        line: inst.line,
        severity: "critical",
        category: "Security",
        title: "Possible hardcoded secret in ENV/ARG",
        description: "Secrets in `ENV` or `ARG` are baked into image history and visible via `docker history`.",
        suggestion: "Inject secrets at runtime via environment variables or BuildKit `--mount=type=secret`.",
      });
    }

    if (inst.instruction === "EXPOSE" && /\b22\b/.test(inst.args)) {
      findings.push({
        id: "expose-ssh",
        line: inst.line,
        severity: "warning",
        category: "Security",
        title: "Exposing SSH port 22 in container",
        description: "Containers should not run SSH daemons; use `docker exec` or `kubectl exec` instead.",
        suggestion: "Remove `EXPOSE 22` and any SSH daemon setup.",
      });
    }
  }

  // 5. Non-root user check
  if (!hasNonRootUser) {
    findings.push({
      id: "root-user",
      line: instructions[instructions.length - 1].line,
      severity: "critical",
      category: "Security",
      title: "Container runs as root (no non-root USER set)",
      description: "Running as UID 0 increases blast radius if the application is compromised.",
      suggestion:
        "Create and switch to a non-root user before `CMD`/`ENTRYPOINT`: `RUN addgroup -S app && adduser -S app -G app` then `USER app`.",
    });
  }

  // 6. Healthcheck check
  if (!hasHealthcheck) {
    findings.push({
      id: "missing-healthcheck",
      line: instructions[instructions.length - 1].line,
      severity: "info",
      category: "Best Practice",
      title: "No HEALTHCHECK instruction defined",
      description: "Adding a `HEALTHCHECK` helps Docker/Compose detect hung processes.",
      suggestion: "Add `HEALTHCHECK --interval=30s --timeout=3s CMD curl -f http://localhost:8080/health || exit 1` (or rely on Kubernetes probes).",
    });
  }

  const penalty = findings.reduce((acc, f) => {
    if (f.severity === "critical") return acc + 20;
    if (f.severity === "warning") return acc + 10;
    return acc + 3;
  }, 0);

  const score = Math.max(0, 100 - penalty);
  const grade =
    score >= 90
      ? "A"
      : score >= 75
      ? "B"
      : score >= 60
      ? "C"
      : score >= 40
      ? "D"
      : "F";

  return {
    score,
    grade,
    findings,
    stats: {
      stages,
      instructions: instructions.length,
      hasNonRootUser,
      hasHealthcheck,
    },
  };
}

export function autoFixDockerfile(input: string): string {
  const lines = input.split(/\r?\n/);
  const fixed: string[] = [];
  let hasUser = false;

  for (const line of lines) {
    let next = line;

    // Pin :latest or untagged FROM to :alpine / :lts-alpine hint
    if (/^\s*FROM\s+/i.test(next)) {
      const m = next.match(/^(\s*FROM\s+)([^\s]+)(.*)$/i);
      if (m && m[2] !== "scratch") {
        if (m[2].endsWith(":latest")) {
          next = `${m[1]}${m[2].replace(/:latest$/, ":20-alpine")}${m[3]}`;
        } else if (!m[2].includes(":") && !m[2].includes("@sha256:")) {
          next = `${m[1]}${m[2]}:20-alpine${m[3]}`;
        }
      }
    }

    // Replace ADD with COPY for local files
    if (/^\s*ADD\s+(?!https?:\/\/)/i.test(next)) {
      next = next.replace(/^(\s*)ADD(\s+)/i, "$1COPY$2");
    }

    // Add --no-install-recommends & cache cleanup for apt-get install
    if (/apt-get\s+install/i.test(next)) {
      if (!/--no-install-recommends/.test(next)) {
        next = next.replace(/apt-get\s+install(\s+-y)?/i, "apt-get install -y --no-install-recommends");
      }
      if (!/\/var\/lib\/apt\/lists\/\*/.test(next)) {
        next = `${next} && rm -rf /var/lib/apt/lists/*`;
      }
    }

    // Add --no-cache for apk add
    if (/apk\s+add/i.test(next) && !/--no-cache/.test(next)) {
      next = next.replace(/apk\s+add/i, "apk add --no-cache");
    }

    // Add --no-cache-dir for pip install
    if (/pip\s+install/i.test(next) && !/--no-cache-dir/.test(next)) {
      next = next.replace(/pip\s+install/i, "pip install --no-cache-dir");
    }

    // Comment out hardcoded secrets in ENV/ARG
    if (
      /^\s*(ENV|ARG)\s+.*(PASSWORD|SECRET|TOKEN|API_KEY|PRIVATE_KEY)\s*=/i.test(next)
    ) {
      next = `# Removed hardcoded secret — inject at runtime:\n# ${next.trim()}`;
    }

    if (/^\s*USER\s+(?!root\b)/i.test(next)) {
      hasUser = true;
    }

    // Insert non-root USER before CMD/ENTRYPOINT if missing
    if (/^\s*(CMD|ENTRYPOINT)\s+/i.test(next) && !hasUser) {
      fixed.push("RUN addgroup -S app && adduser -S app -G app");
      fixed.push("USER app");
      hasUser = true;
    }

    fixed.push(next);
  }

  return fixed.join("\n");
}

export function suggestDockerignore(input: string): string {
  const base = [".git", ".gitignore", ".env", ".env.*", "*.log", "README.md"];
  if (/npm|yarn|pnpm|node/i.test(input)) {
    base.push("node_modules", ".next", "dist", "coverage");
  }
  if (/pip|python|requirements\.txt|poetry/i.test(input)) {
    base.push("__pycache__", "*.pyc", ".venv", "venv", ".pytest_cache");
  }
  if (/go\s+build|go\.mod/i.test(input)) {
    base.push("bin/", "*.test");
  }
  return Array.from(new Set(base)).join("\n");
}

