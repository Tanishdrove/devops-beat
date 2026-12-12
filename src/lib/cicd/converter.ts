import * as yaml from "js-yaml";

export type CicdFormat = "github" | "gitlab" | "jenkins";

export interface PipelineJob {
  id: string;
  name: string;
  stage: string;
  needs: string[];
  image?: string;
  steps: string[];
  estMinutes: number;
}

export interface PipelineIR {
  name: string;
  triggers: string[];
  jobs: PipelineJob[];
  criticalPath: string[];
  totalCriticalMinutes: number;
  parseError?: string;
}

function estimateJobMinutes(steps: string[]): number {
  const joined = steps.join(" ").toLowerCase();
  let mins = Math.max(1, Math.min(steps.length, 4));
  if (/(docker build|buildx|mvn|gradle|cargo build|next build)/.test(joined)) {
    mins += 4;
  }
  if (/(e2e|playwright|cypress|integration|sonar)/.test(joined)) {
    mins += 5;
  }
  if (/(test|pytest|jest|vitest|lint)/.test(joined)) {
    mins += 2;
  }
  return mins;
}

function computeCriticalPath(jobs: PipelineJob[]): {
  criticalPath: string[];
  totalCriticalMinutes: number;
} {
  if (jobs.length === 0) return { criticalPath: [], totalCriticalMinutes: 0 };
  const jobMap = new Map(jobs.map((j) => [j.id, j]));
  const memo = new Map<string, { cost: number; path: string[] }>();
  const visiting = new Set<string>();

  function dfs(id: string): { cost: number; path: string[] } {
    if (memo.has(id)) return memo.get(id)!;
    if (visiting.has(id)) return { cost: 0, path: [] };
    visiting.add(id);

    const job = jobMap.get(id);
    if (!job) {
      visiting.delete(id);
      return { cost: 0, path: [] };
    }

    let bestPrev: { cost: number; path: string[] } = { cost: 0, path: [] };
    for (const dep of job.needs) {
      if (jobMap.has(dep)) {
        const res = dfs(dep);
        if (res.cost > bestPrev.cost) {
          bestPrev = res;
        }
      }
    }

    visiting.delete(id);
    const result = {
      cost: bestPrev.cost + job.estMinutes,
      path: [...bestPrev.path, job.id],
    };
    memo.set(id, result);
    return result;
  }

  let best: { cost: number; path: string[] } = { cost: 0, path: [] };
  for (const job of jobs) {
    const res = dfs(job.id);
    if (res.cost > best.cost) best = res;
  }

  return { criticalPath: best.path, totalCriticalMinutes: best.cost };
}

function parseGitHubActions(input: string): Omit<PipelineIR, "criticalPath" | "totalCriticalMinutes"> {
  const doc = yaml.load(input) as Record<string, unknown> | null;
  if (!doc || typeof doc !== "object") {
    throw new Error("Invalid GitHub Actions YAML");
  }

  const name = typeof doc.name === "string" ? doc.name : "CI Pipeline";
  const onField = doc.on;
  const triggers =
    typeof onField === "string"
      ? [onField]
      : Array.isArray(onField)
      ? onField.map(String)
      : onField && typeof onField === "object"
      ? Object.keys(onField)
      : ["push"];

  const rawJobs = (doc.jobs || {}) as Record<string, Record<string, unknown>>;
  const jobs: PipelineJob[] = Object.entries(rawJobs).map(([id, cfg]) => {
    const needsRaw = cfg.needs;
    const needs =
      typeof needsRaw === "string"
        ? [needsRaw]
        : Array.isArray(needsRaw)
        ? needsRaw.map(String)
        : [];

    const rawSteps = Array.isArray(cfg.steps) ? cfg.steps : [];
    const steps = rawSteps.map((s) => {
      if (typeof s === "object" && s !== null) {
        const stepObj = s as Record<string, unknown>;
        if (typeof stepObj.run === "string") return stepObj.run.split("\n")[0].trim();
        if (typeof stepObj.uses === "string") return `uses: ${stepObj.uses}`;
        if (typeof stepObj.name === "string") return stepObj.name;
      }
      return "step";
    });

    const image =
      typeof cfg["runs-on"] === "string" ? cfg["runs-on"] : "ubuntu-latest";

    return {
      id,
      name: typeof cfg.name === "string" ? cfg.name : id,
      stage: needs.length === 0 ? "build" : "downstream",
      needs,
      image,
      steps,
      estMinutes: estimateJobMinutes(steps),
    };
  });

  return { name, triggers, jobs };
}

function parseGitLabCI(input: string): Omit<PipelineIR, "criticalPath" | "totalCriticalMinutes"> {
  const doc = yaml.load(input) as Record<string, unknown> | null;
  if (!doc || typeof doc !== "object") {
    throw new Error("Invalid GitLab CI YAML");
  }

  const reserved = new Set([
    "stages",
    "variables",
    "default",
    "image",
    "before_script",
    "after_script",
    "cache",
    "include",
    "workflow",
  ]);

  const stagesOrder = Array.isArray(doc.stages)
    ? doc.stages.map(String)
    : ["build", "test", "deploy"];

  const defaultImage = typeof doc.image === "string" ? doc.image : "alpine:latest";
  const stageJobs = new Map<string, string[]>();
  const rawJobEntries = Object.entries(doc).filter(
    ([k, v]) => !reserved.has(k) && !k.startsWith(".") && v && typeof v === "object"
  );

  for (const [id, val] of rawJobEntries) {
    const cfg = val as Record<string, unknown>;
    const st = typeof cfg.stage === "string" ? cfg.stage : "test";
    if (!stageJobs.has(st)) stageJobs.set(st, []);
    stageJobs.get(st)!.push(id);
  }

  const jobs: PipelineJob[] = rawJobEntries.map(([id, val]) => {
    const cfg = val as Record<string, unknown>;
    const stage = typeof cfg.stage === "string" ? cfg.stage : "test";
    let needs: string[] = [];

    if (Array.isArray(cfg.needs)) {
      needs = cfg.needs.map((n) =>
        typeof n === "string" ? n : String((n as Record<string, unknown>).job || "")
      ).filter(Boolean);
    } else {
      // Infer stage dependency from previous stage
      const idx = stagesOrder.indexOf(stage);
      if (idx > 0) {
        for (let p = idx - 1; p >= 0; p--) {
          const prev = stageJobs.get(stagesOrder[p]);
          if (prev && prev.length > 0) {
            needs = [...prev];
            break;
          }
        }
      }
    }

    const steps = Array.isArray(cfg.script)
      ? cfg.script.map(String)
      : typeof cfg.script === "string"
      ? [cfg.script]
      : ["echo 'ok'"];

    return {
      id,
      name: id,
      stage,
      needs,
      image: typeof cfg.image === "string" ? cfg.image : defaultImage,
      steps,
      estMinutes: estimateJobMinutes(steps),
    };
  });

  return { name: "GitLab CI Pipeline", triggers: ["push", "merge_request"], jobs };
}

function parseJenkinsfile(input: string): Omit<PipelineIR, "criticalPath" | "totalCriticalMinutes"> {
  const stageRegex = /stage\s*\(\s*['"]([^'"]+)['"]\s*\)\s*\{([\s\S]*?)(?=\n\s*stage\s*\(|\n\s*\}\s*\n\s*post|\n\s*\}\s*$)/g;
  const jobs: PipelineJob[] = [];
  let match: RegExpExecArray | null;
  let prevId: string | null = null;

  while ((match = stageRegex.exec(input)) !== null) {
    const name = match[1].trim();
    const body = match[2];
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    const shMatches = [...body.matchAll(/sh\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    const steps = shMatches.length > 0 ? shMatches : [`# stage: ${name}`];

    jobs.push({
      id,
      name,
      stage: id,
      needs: prevId ? [prevId] : [],
      image: "jenkins/agent",
      steps,
      estMinutes: estimateJobMinutes(steps),
    });
    prevId = id;
  }

  if (jobs.length === 0) {
    throw new Error("No declarative `stage('...')` blocks found in Jenkinsfile");
  }

  return { name: "Jenkins Declarative Pipeline", triggers: ["scm"], jobs };
}

export function parsePipeline(input: string, format: CicdFormat): PipelineIR {
  if (!input.trim()) {
    return {
      name: "Empty",
      triggers: [],
      jobs: [],
      criticalPath: [],
      totalCriticalMinutes: 0,
    };
  }

  try {
    const base =
      format === "github"
        ? parseGitHubActions(input)
        : format === "gitlab"
        ? parseGitLabCI(input)
        : parseJenkinsfile(input);

    const { criticalPath, totalCriticalMinutes } = computeCriticalPath(base.jobs);
    return { ...base, criticalPath, totalCriticalMinutes };
  } catch (err) {
    return {
      name: "Parse Error",
      triggers: [],
      jobs: [],
      criticalPath: [],
      totalCriticalMinutes: 0,
      parseError: err instanceof Error ? err.message : "Failed to parse pipeline",
    };
  }
}

export function serializePipeline(ir: PipelineIR, target: CicdFormat): string {
  if (ir.parseError || ir.jobs.length === 0) return "";

  if (target === "github") {
    const jobsObj: Record<string, unknown> = {};
    for (const job of ir.jobs) {
      jobsObj[job.id] = {
        "runs-on": "ubuntu-latest",
        ...(job.needs.length > 0 ? { needs: job.needs } : {}),
        steps: [
          { uses: "actions/checkout@v4" },
          ...job.steps.map((s) =>
            s.startsWith("uses:")
              ? { uses: s.replace(/^uses:\s*/, "") }
              : { run: s }
          ),
        ],
      };
    }
    return yaml.dump({
      name: ir.name,
      on: ir.triggers.length ? ir.triggers : ["push"],
      jobs: jobsObj,
    });
  }

  if (target === "gitlab") {
    const stages = Array.from(new Set(ir.jobs.map((j) => j.stage || j.id)));
    const doc: Record<string, unknown> = { stages };
    for (const job of ir.jobs) {
      doc[job.id] = {
        stage: job.stage || job.id,
        ...(job.image && !job.image.includes("ubuntu-latest") ? { image: job.image } : {}),
        ...(job.needs.length > 0 ? { needs: job.needs } : {}),
        script: job.steps.length ? job.steps : ["echo 'done'"],
      };
    }
    return yaml.dump(doc);
  }

  // Jenkinsfile
  const stagesStr = ir.jobs
    .map((job) => {
      const stepsStr = job.steps
        .map((s) => `        sh '${s.replace(/'/g, "\\'")}'`)
        .join("\n");
      return `    stage('${job.name}') {\n      steps {\n${stepsStr}\n      }\n    }`;
    })
    .join("\n");

  return `pipeline {\n  agent any\n  stages {\n${stagesStr}\n  }\n}`;
}
