import * as yaml from "js-yaml";

export type CicdFormat = "github" | "gitlab" | "jenkins" | "bitbucket" | "azure";

export type SecurityGateId = "gitleaks" | "semgrep" | "trivy" | "checkov" | "cosign";

export interface PipelineSecurityOptions {
  gates: SecurityGateId[];
  privateInfra: boolean;
}

export const SECURITY_GATE_CATALOG: {
  id: SecurityGateId;
  label: string;
  phase: "pre-build" | "post-build";
  step: string;
  estMinutes: number;
}[] = [
  {
    id: "gitleaks",
    label: "Secrets (Gitleaks)",
    phase: "pre-build",
    step: "gitleaks detect --source . --no-git -v",
    estMinutes: 1,
  },
  {
    id: "semgrep",
    label: "SAST (Semgrep)",
    phase: "pre-build",
    step: "semgrep scan --config auto --error",
    estMinutes: 2,
  },
  {
    id: "checkov",
    label: "IaC (Checkov)",
    phase: "pre-build",
    step: "checkov -d . --compact --quiet",
    estMinutes: 2,
  },
  {
    id: "trivy",
    label: "Container CVE (Trivy)",
    phase: "post-build",
    step: "trivy image --exit-code 1 --severity CRITICAL,HIGH app:latest",
    estMinutes: 2,
  },
  {
    id: "cosign",
    label: "SBOM & Sign (Cosign)",
    phase: "post-build",
    step: "syft app:latest -o spdx-json > sbom.json && cosign sign --yes app:latest",
    estMinutes: 1,
  },
];

export function detectPipelineFormat(input: string): CicdFormat | null {
  const t = input.trim();
  if (!t) return null;
  if (/^\s*pipeline\s*\{/m.test(t) || /stage\s*\(\s*['"]/.test(t)) {
    return "jenkins";
  }
  if (/^\s*pipelines\s*:/m.test(t)) return "bitbucket";
  if (/^\s*pool\s*:/m.test(t) || /^\s*-\s*task\s*:/m.test(t)) return "azure";
  if (/^\s*stages\s*:/m.test(t) && /^\s*script\s*:/m.test(t)) return "gitlab";
  if (/^\s*jobs\s*:/m.test(t) && /runs-on\s*:/m.test(t)) return "github";
  return null;
}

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

function parseBitbucketPipelines(input: string): Omit<PipelineIR, "criticalPath" | "totalCriticalMinutes"> {
  const doc = yaml.load(input) as Record<string, unknown> | null;
  if (!doc || typeof doc !== "object") {
    throw new Error("Invalid Bitbucket Pipelines YAML");
  }

  const defaultImage = typeof doc.image === "string" ? doc.image : "atlassian/default-image:4";
  const pipelines = (doc.pipelines || {}) as Record<string, unknown>;
  let rawSequence: unknown[] = [];

  if (Array.isArray(pipelines.default)) {
    rawSequence = pipelines.default;
  } else if (pipelines.branches && typeof pipelines.branches === "object") {
    const firstBranch = Object.values(pipelines.branches as Record<string, unknown>)[0];
    if (Array.isArray(firstBranch)) rawSequence = firstBranch;
  } else if (pipelines["pull-requests"] && typeof pipelines["pull-requests"] === "object") {
    const firstPr = Object.values(pipelines["pull-requests"] as Record<string, unknown>)[0];
    if (Array.isArray(firstPr)) rawSequence = firstPr;
  }

  if (rawSequence.length === 0) {
    throw new Error("No pipeline steps found under `pipelines.default` or `pipelines.branches`");
  }

  const jobs: PipelineJob[] = [];
  let prevLayerIds: string[] = [];
  let stepCounter = 1;

  const toJob = (stepObj: Record<string, unknown>, needs: string[]): PipelineJob => {
    const rawName = typeof stepObj.name === "string" ? stepObj.name : `step_${stepCounter}`;
    const id = rawName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || `step_${stepCounter}`;
    stepCounter++;
    const steps = Array.isArray(stepObj.script)
      ? stepObj.script.map(String)
      : ["echo 'step'"];
    const image = typeof stepObj.image === "string" ? stepObj.image : defaultImage;
    return {
      id,
      name: rawName,
      stage: "pipeline",
      needs,
      image,
      steps,
      estMinutes: estimateJobMinutes(steps),
    };
  };

  for (const item of rawSequence) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;

    if (entry.step && typeof entry.step === "object") {
      const job = toJob(entry.step as Record<string, unknown>, [...prevLayerIds]);
      jobs.push(job);
      prevLayerIds = [job.id];
    } else if (Array.isArray(entry.parallel)) {
      const parallelIds: string[] = [];
      for (const pItem of entry.parallel) {
        if (pItem && typeof pItem === "object" && (pItem as Record<string, unknown>).step) {
          const job = toJob(
            (pItem as Record<string, unknown>).step as Record<string, unknown>,
            [...prevLayerIds]
          );
          jobs.push(job);
          parallelIds.push(job.id);
        }
      }
      if (parallelIds.length > 0) prevLayerIds = parallelIds;
    }
  }

  return { name: "Bitbucket Pipeline", triggers: ["push"], jobs };
}

function parseAzurePipelines(input: string): Omit<PipelineIR, "criticalPath" | "totalCriticalMinutes"> {
  const doc = yaml.load(input) as Record<string, unknown> | null;
  if (!doc || typeof doc !== "object") {
    throw new Error("Invalid Azure Pipelines YAML");
  }

  const triggerRaw = doc.trigger;
  const triggers = Array.isArray(triggerRaw)
    ? triggerRaw.map(String)
    : typeof triggerRaw === "string"
    ? [triggerRaw]
    : ["main"];

  const pool = doc.pool as Record<string, unknown> | undefined;
  const defaultImage =
    typeof pool?.vmImage === "string" ? pool.vmImage : "ubuntu-latest";

  const extractSteps = (rawSteps: unknown): string[] => {
    if (!Array.isArray(rawSteps)) return ["echo 'step'"];
    return rawSteps.map((s) => {
      if (typeof s === "object" && s !== null) {
        const obj = s as Record<string, unknown>;
        if (typeof obj.script === "string") return obj.script.split("\n")[0].trim();
        if (typeof obj.bash === "string") return obj.bash.split("\n")[0].trim();
        if (typeof obj.pwsh === "string") return obj.pwsh.split("\n")[0].trim();
        if (typeof obj.task === "string") {
          const inputs = obj.inputs as Record<string, unknown> | undefined;
          const cmd = typeof inputs?.command === "string" ? ` (${inputs.command})` : "";
          return `task: ${obj.task}${cmd}`;
        }
        if (typeof obj.displayName === "string") return obj.displayName;
      }
      return "step";
    });
  };

  const normalizeDependsOn = (dep: unknown): string[] => {
    if (typeof dep === "string") return [dep];
    if (Array.isArray(dep)) return dep.map(String);
    return [];
  };

  const jobs: PipelineJob[] = [];

  if (Array.isArray(doc.stages)) {
    const stageToJobIds = new Map<string, string[]>();
    let prevStageIds: string[] = [];

    for (const rawStage of doc.stages) {
      if (!rawStage || typeof rawStage !== "object") continue;
      const st = rawStage as Record<string, unknown>;
      const stageName = typeof st.stage === "string" ? st.stage : `stage_${jobs.length + 1}`;
      const stageDeps = normalizeDependsOn(st.dependsOn);
      const inheritedNeeds =
        stageDeps.length > 0
          ? stageDeps.flatMap((d) => stageToJobIds.get(d) || [])
          : prevStageIds;

      const stageJobs = Array.isArray(st.jobs) ? st.jobs : [];
      const currentStageJobIds: string[] = [];

      for (const rawJob of stageJobs) {
        if (!rawJob || typeof rawJob !== "object") continue;
        const jb = rawJob as Record<string, unknown>;
        const jobId = typeof jb.job === "string" ? jb.job : `${stageName}_job_${jobs.length + 1}`;
        const jobDeps = normalizeDependsOn(jb.dependsOn);
        const steps = extractSteps(jb.steps);
        jobs.push({
          id: jobId,
          name: typeof jb.displayName === "string" ? jb.displayName : jobId,
          stage: stageName,
          needs: jobDeps.length > 0 ? jobDeps : [...inheritedNeeds],
          image: defaultImage,
          steps,
          estMinutes: estimateJobMinutes(steps),
        });
        currentStageJobIds.push(jobId);
      }

      stageToJobIds.set(stageName, currentStageJobIds);
      if (currentStageJobIds.length > 0) prevStageIds = currentStageJobIds;
    }
  } else if (Array.isArray(doc.jobs)) {
    for (const rawJob of doc.jobs) {
      if (!rawJob || typeof rawJob !== "object") continue;
      const jb = rawJob as Record<string, unknown>;
      const jobId = typeof jb.job === "string" ? jb.job : `job_${jobs.length + 1}`;
      const steps = extractSteps(jb.steps);
      jobs.push({
        id: jobId,
        name: typeof jb.displayName === "string" ? jb.displayName : jobId,
        stage: "default",
        needs: normalizeDependsOn(jb.dependsOn),
        image: defaultImage,
        steps,
        estMinutes: estimateJobMinutes(steps),
      });
    }
  } else {
    throw new Error("No `stages` or `jobs` found in Azure Pipelines YAML");
  }

  return { name: "Azure DevOps Pipeline", triggers, jobs };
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
        : format === "bitbucket"
        ? parseBitbucketPipelines(input)
        : format === "azure"
        ? parseAzurePipelines(input)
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

export function applyDevSecOpsToIR(
  ir: PipelineIR,
  opts: PipelineSecurityOptions
): PipelineIR {
  if (ir.parseError || ir.jobs.length === 0) return ir;
  if (opts.gates.length === 0 && !opts.privateInfra) return ir;

  const jobs = ir.jobs.map((j) => ({
    ...j,
    needs: [...j.needs],
    steps: [...j.steps],
    image: opts.privateInfra ? "private-self-hosted" : j.image,
  }));

  const preGates = SECURITY_GATE_CATALOG.filter(
    (g) => g.phase === "pre-build" && opts.gates.includes(g.id)
  );
  const postGates = SECURITY_GATE_CATALOG.filter(
    (g) => g.phase === "post-build" && opts.gates.includes(g.id)
  );

  // Identify root jobs (no dependencies) and deploy jobs (last/deploy)
  const rootJobIds = jobs.filter((j) => j.needs.length === 0).map((j) => j.id);
  const deployJobs = jobs.filter((j) => /deploy|release|prod/i.test(j.id + j.name));
  const buildJobs = jobs.filter(
    (j) => /build|docker|image|package/i.test(j.id + j.name) && !deployJobs.includes(j)
  );

  const preGateIds: string[] = [];
  for (const g of preGates) {
    const id = `sec_${g.id}`;
    preGateIds.push(id);
    jobs.unshift({
      id,
      name: g.label,
      stage: "security-pre",
      needs: [],
      image: opts.privateInfra ? "private-self-hosted" : "alpine:latest",
      steps: [g.step],
      estMinutes: g.estMinutes,
    });
  }

  // Root build/test jobs wait on pre-build security gates if any
  if (preGateIds.length > 0) {
    for (const j of jobs) {
      if (rootJobIds.includes(j.id)) {
        j.needs.push(...preGateIds);
      }
    }
  }

  const postGateAnchorIds =
    buildJobs.length > 0
      ? buildJobs.map((j) => j.id)
      : jobs
          .filter((j) => !deployJobs.includes(j) && !preGateIds.includes(j.id))
          .slice(-1)
          .map((j) => j.id);

  const postGateIds: string[] = [];
  for (const g of postGates) {
    const id = `sec_${g.id}`;
    postGateIds.push(id);
    jobs.push({
      id,
      name: g.label,
      stage: "security-post",
      needs: [...postGateAnchorIds],
      image: opts.privateInfra ? "private-self-hosted" : "alpine:latest",
      steps: [g.step],
      estMinutes: g.estMinutes,
    });
  }

  if (postGateIds.length > 0) {
    for (const d of deployJobs) {
      d.needs = Array.from(new Set([...d.needs, ...postGateIds]));
    }
  }

  const { criticalPath, totalCriticalMinutes } = computeCriticalPath(jobs);
  return { ...ir, jobs, criticalPath, totalCriticalMinutes };
}

export function serializePipeline(
  ir: PipelineIR,
  target: CicdFormat,
  opts: PipelineSecurityOptions = { gates: [], privateInfra: false }
): string {
  if (ir.parseError || ir.jobs.length === 0) return "";

  if (target === "github") {
    const jobsObj: Record<string, unknown> = {};
    for (const job of ir.jobs) {
      jobsObj[job.id] = {
        "runs-on": opts.privateInfra
          ? ["self-hosted", "linux", "private-vpc"]
          : "ubuntu-latest",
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
        ...(opts.privateInfra ? { tags: ["private-runner", "vpc"] } : {}),
        ...(job.image && !job.image.includes("ubuntu-latest") && !opts.privateInfra
          ? { image: job.image }
          : {}),
        ...(job.needs.length > 0 ? { needs: job.needs } : {}),
        script: job.steps.length ? job.steps : ["echo 'done'"],
      };
    }
    return yaml.dump(doc);
  }

  if (target === "bitbucket") {
    // Group jobs with identical `needs` into `parallel` blocks when >1 job shares the same dependencies
    const groups: PipelineJob[][] = [];
    const byNeedsKey = new Map<string, PipelineJob[]>();
    for (const job of ir.jobs) {
      const key = [...job.needs].sort().join(",");
      if (!byNeedsKey.has(key)) {
        const arr: PipelineJob[] = [];
        byNeedsKey.set(key, arr);
        groups.push(arr);
      }
      byNeedsKey.get(key)!.push(job);
    }

    const defaultSteps = groups.map((grp) => {
      if (grp.length === 1) {
        const j = grp[0];
        return {
          step: {
            name: j.name,
            ...(opts.privateInfra ? { "runs-on": ["self.hosted", "linux"] } : {}),
            script: j.steps.length ? j.steps : ["echo 'done'"],
          },
        };
      }
      return {
        parallel: grp.map((j) => ({
          step: {
            name: j.name,
            ...(opts.privateInfra ? { "runs-on": ["self.hosted", "linux"] } : {}),
            script: j.steps.length ? j.steps : ["echo 'done'"],
          },
        })),
      };
    });

    return yaml.dump({
      image: "node:22-alpine",
      pipelines: {
        default: defaultSteps,
      },
    });
  }

  if (target === "azure") {
    const mapStepToAzure = (step: string): Record<string, unknown> => {
      const lower = step.toLowerCase();
      if (lower.startsWith("task:")) {
        const taskName = step.replace(/^task:\s*/i, "").split(" ")[0].trim();
        return { task: taskName, displayName: `Run ${taskName}` };
      }
      if (lower.includes("actions/setup-node")) {
        return {
          task: "NodeTool@0",
          displayName: "Setup Node.js",
          inputs: { versionSpec: "20.x" },
        };
      }
      if (lower.includes("docker build")) {
        return {
          task: "Docker@2",
          displayName: "Build and push Docker image",
          inputs: { command: "buildAndPush", dockerfile: "Dockerfile" },
        };
      }
      if (lower.includes("helm upgrade") || lower.includes("helm install")) {
        return {
          task: "HelmDeploy@0",
          displayName: "Deploy Helm chart",
          inputs: { command: "upgrade", chartType: "FilePath", chartPath: "./chart" },
        };
      }
      if (lower.includes("terraform ")) {
        return {
          task: "TerraformTaskV4@4",
          displayName: "Run Terraform",
          inputs: { provider: "azurerm", command: "plan" },
        };
      }
      if (lower.startsWith("az ")) {
        return {
          task: "AzureCLI@2",
          displayName: "Run Azure CLI",
          inputs: { scriptType: "bash", scriptLocation: "inlineScript", inlineScript: step },
        };
      }
      return { script: step };
    };

    return yaml.dump({
      trigger: ir.triggers.length ? ir.triggers : ["main"],
      pool: opts.privateInfra
        ? { name: "Private-SelfHosted-Pool" }
        : { vmImage: "ubuntu-latest" },
      jobs: ir.jobs.map((job) => ({
        job: job.id,
        displayName: job.name,
        ...(job.needs.length > 0 ? { dependsOn: job.needs } : {}),
        steps: (job.steps.length ? job.steps : ["echo 'done'"]).map(mapStepToAzure),
      })),
    });
  }

  // Jenkinsfile
  const agentBlock = opts.privateInfra
    ? "agent { label 'private-infra' }"
    : "agent any";
  const stagesStr = ir.jobs
    .map((job) => {
      const stepsStr = job.steps
        .map((s) => `        sh '${s.replace(/'/g, "\\'")}'`)
        .join("\n");
      return `    stage('${job.name}') {\n      steps {\n${stepsStr}\n      }\n    }`;
    })
    .join("\n");

  return `pipeline {\n  ${agentBlock}\n  stages {\n${stagesStr}\n  }\n}`;
}
