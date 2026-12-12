import * as yaml from "js-yaml";
import type { Severity } from "./dockerfile";

export interface K8sFinding {
  id: string;
  resource: string;
  severity: Severity;
  category: "Security" | "Reliability" | "Deprecation" | "Resources" | "Schema & Typos";
  title: string;
  description: string;
  suggestion: string;
}

export type PssProfile = "baseline" | "restricted";

export interface K8sLintResult {
  resources: { kind: string; name: string; apiVersion: string }[];
  findings: K8sFinding[];
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  parseError?: string;
  isHelmTemplate: boolean;
}

const KNOWN_KINDS = [
  "Deployment",
  "StatefulSet",
  "DaemonSet",
  "ReplicaSet",
  "Pod",
  "Service",
  "Ingress",
  "ConfigMap",
  "Secret",
  "Job",
  "CronJob",
  "ServiceAccount",
  "Role",
  "ClusterRole",
  "RoleBinding",
  "ClusterRoleBinding",
  "HorizontalPodAutoscaler",
  "PodDisruptionBudget",
  "NetworkPolicy",
  "PersistentVolumeClaim",
  "Namespace",
];

const KEY_TYPO_SUGGESTIONS: Record<string, string> = {
  apiversion: "apiVersion",
  metdata: "metadata",
  metadat: "metadata",
  specc: "spec",
  spce: "spec",
  knd: "kind",
  replica: "replicas",
  container: "containers",
  resource: "resources",
  securitycontext: "securityContext",
  livenessprobe: "livenessProbe",
  readinessprobe: "readinessProbe",
  volumemounts: "volumeMounts",
  volumemount: "volumeMounts",
  envfrom: "envFrom",
  serviceaccountname: "serviceAccountName",
  restartpolicy: "restartPolicy",
  imagepullpolicy: "imagePullPolicy",
  containerport: "containerPort",
};

function scanForKeyTypos(
  obj: unknown,
  resourceLabel: string,
  findings: K8sFinding[],
  depth = 0
) {
  if (!obj || typeof obj !== "object" || depth > 8) return;
  if (Array.isArray(obj)) {
    for (const item of obj) scanForKeyTypos(item, resourceLabel, findings, depth + 1);
    return;
  }
  for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
    const lower = key.toLowerCase();
    const expected = KEY_TYPO_SUGGESTIONS[lower];
    if (expected && key !== expected) {
      findings.push({
        id: `typo-${key}-${resourceLabel}`,
        resource: resourceLabel,
        severity: "critical",
        category: "Schema & Typos",
        title: `Possible key typo or wrong casing: "${key}"`,
        description: `Kubernetes YAML is case-sensitive and ignores unknown keys like \`${key}\`.`,
        suggestion: `Rename \`${key}\` to \`${expected}\`.`,
      });
    }
    scanForKeyTypos(val, resourceLabel, findings, depth + 1);
  }
}

const DEPRECATED_APIS: Record<string, string> = {
  "extensions/v1beta1": "apps/v1 (Deployments/DaemonSets) or networking.k8s.io/v1 (Ingress)",
  "apps/v1beta1": "apps/v1",
  "apps/v1beta2": "apps/v1",
  "networking.k8s.io/v1beta1": "networking.k8s.io/v1",
  "policy/v1beta1": "PodSecurityPolicy was removed in K8s 1.25; use Pod Security Admission or policy/v1 (PDB).",
  "batch/v1beta1": "batch/v1 (CronJob)",
};

function sanitizeHelmTemplate(input: string): { sanitized: string; isHelm: boolean } {
  const isHelm = /\{\{[-~]?\s*[\s\S]*?\s*[-~]?\}\}/.test(input);
  if (!isHelm) return { sanitized: input, isHelm: false };

  const lines = input.split(/\r?\n/);
  const cleaned = lines
    .map((line) => {
      const trimmed = line.trim();
      // Drop standalone Helm control directives like {{- if ... }} or {{- end }}
      if (/^\{\{[-~]?\s*(if|else|end|range|with|define|block|include|template)\b/.test(trimmed)) {
        return "";
      }
      // Replace inline {{ ... }} values with safe placeholder strings
      return line.replace(/\{\{[\s\S]*?\}\}/g, '"helm-value"');
    })
    .join("\n");

  return { sanitized: cleaned, isHelm: true };
}

interface K8sDoc {
  apiVersion?: string;
  kind?: string;
  metadata?: { name?: string; namespace?: string };
  spec?: {
    replicas?: number;
    hostNetwork?: boolean;
    hostPID?: boolean;
    hostIPC?: boolean;
    securityContext?: {
      runAsNonRoot?: boolean;
    };
    containers?: K8sContainer[];
    initContainers?: K8sContainer[];
    template?: {
      spec?: {
        hostNetwork?: boolean;
        hostPID?: boolean;
        hostIPC?: boolean;
        securityContext?: { runAsNonRoot?: boolean };
        containers?: K8sContainer[];
        initContainers?: K8sContainer[];
      };
    };
  };
}

interface K8sContainer {
  name?: string;
  image?: string;
  resources?: {
    requests?: { cpu?: string; memory?: string };
    limits?: { cpu?: string; memory?: string };
  };
  securityContext?: {
    runAsNonRoot?: boolean;
    allowPrivilegeEscalation?: boolean;
    readOnlyRootFilesystem?: boolean;
    privileged?: boolean;
  };
  livenessProbe?: unknown;
  readinessProbe?: unknown;
}

export function lintKubernetesManifest(
  input: string,
  profile: PssProfile = "restricted"
): K8sLintResult {
  if (!input.trim()) {
    return { resources: [], findings: [], score: 100, grade: "A", isHelmTemplate: false };
  }

  const { sanitized, isHelm } = sanitizeHelmTemplate(input);
  let docs: unknown[] = [];

  try {
    docs = yaml.loadAll(sanitized).filter((d) => d && typeof d === "object");
  } catch (err) {
    return {
      resources: [],
      findings: [],
      score: 0,
      grade: "F",
      isHelmTemplate: isHelm,
      parseError: err instanceof Error ? err.message : "Invalid YAML syntax",
    };
  }

  const resources: { kind: string; name: string; apiVersion: string }[] = [];
  const findings: K8sFinding[] = [];

  for (const rawDoc of docs) {
    const doc = rawDoc as K8sDoc & Record<string, unknown>;
    const kind = doc.kind || "Unknown";
    const apiVersion = doc.apiVersion || "unknown";
    const name = doc.metadata?.name || "unnamed";
    const resourceLabel = `${kind}/${name}`;

    resources.push({ kind, name, apiVersion });

    // 0. Schema & typo checks
    scanForKeyTypos(doc, resourceLabel, findings);

    if (!doc.apiVersion) {
      findings.push({
        id: `missing-apiversion-${resourceLabel}`,
        resource: resourceLabel,
        severity: "critical",
        category: "Schema & Typos",
        title: "Missing required field: apiVersion",
        description: "Every Kubernetes manifest requires `apiVersion`.",
        suggestion: "Add `apiVersion: apps/v1` (for Deployments) or `apiVersion: v1`.",
      });
    }
    if (!doc.kind) {
      findings.push({
        id: `missing-kind-${resourceLabel}`,
        resource: resourceLabel,
        severity: "critical",
        category: "Schema & Typos",
        title: "Missing required field: kind",
        description: "Every Kubernetes manifest requires `kind`.",
        suggestion: "Add `kind: Deployment` (or Service, ConfigMap, etc.).",
      });
    } else if (!KNOWN_KINDS.includes(kind)) {
      const approx = KNOWN_KINDS.find(
        (k) =>
          k.toLowerCase() === kind.toLowerCase() ||
          k.toLowerCase().startsWith(kind.toLowerCase().slice(0, 4))
      );
      if (approx) {
        findings.push({
          id: `kind-typo-${resourceLabel}`,
          resource: resourceLabel,
          severity: "critical",
          category: "Schema & Typos",
          title: `Unknown kind "${kind}" — did you mean "${approx}"?`,
          description: `\`${kind}\` is not a standard Kubernetes resource kind.`,
          suggestion: `Change \`kind: ${kind}\` to \`kind: ${approx}\`.`,
        });
      }
    }

    if (!doc.metadata?.name) {
      findings.push({
        id: `missing-name-${resourceLabel}`,
        resource: resourceLabel,
        severity: "warning",
        category: "Schema & Typos",
        title: "Missing metadata.name",
        description: "Resources should define `metadata.name`.",
        suggestion: "Add `metadata:\\n  name: my-app`.",
      });
    }

    if (["Deployment", "StatefulSet", "DaemonSet"].includes(kind)) {
      const rawSpec = doc.spec as Record<string, unknown> | undefined;
      if (rawSpec && !rawSpec.selector && !isHelm) {
        findings.push({
          id: `missing-selector-${resourceLabel}`,
          resource: resourceLabel,
          severity: "warning",
          category: "Schema & Typos",
          title: `${kind} is missing spec.selector`,
          description: `In \`apps/v1\`, \`${kind}\` requires \`spec.selector.matchLabels\` matching \`spec.template.metadata.labels\`.`,
          suggestion: "Add `spec.selector.matchLabels`.",
        });
      }
      if (rawSpec?.containers && !rawSpec?.template) {
        findings.push({
          id: `misplaced-containers-${resourceLabel}`,
          resource: resourceLabel,
          severity: "critical",
          category: "Schema & Typos",
          title: `spec.containers is in the wrong place for ${kind}`,
          description: `For a \`${kind}\`, \`containers\` must be nested under \`spec.template.spec.containers\`, not \`spec.containers\`.`,
          suggestion: "Move `containers` inside `spec.template.spec.containers`.",
        });
      }
    }

    // 1. Deprecated APIs
    if (DEPRECATED_APIS[apiVersion]) {
      findings.push({
        id: `deprecated-api-${resourceLabel}`,
        resource: resourceLabel,
        severity: "critical",
        category: "Deprecation",
        title: `Deprecated apiVersion: ${apiVersion}`,
        description: `${apiVersion} is deprecated or removed in modern Kubernetes clusters.`,
        suggestion: `Migrate to \`${DEPRECATED_APIS[apiVersion]}\`.`,
      });
    }

    // Extract PodSpec (works for Pod, Deployment, StatefulSet, DaemonSet, Job)
    const podSpec = doc.spec?.template?.spec || doc.spec;
    if (!podSpec) continue;

    if (podSpec.hostNetwork || podSpec.hostPID || podSpec.hostIPC) {
      findings.push({
        id: `host-ns-${resourceLabel}`,
        resource: resourceLabel,
        severity: "critical",
        category: "Security",
        title: "Pod shares host network/PID/IPC namespace",
        description: "Enabling `hostNetwork`, `hostPID`, or `hostIPC` breaks container isolation.",
        suggestion: "Remove `hostNetwork`/`hostPID`/`hostIPC` unless strictly required for a CNI or node agent.",
      });
    }

    if (kind === "Deployment" && doc.spec?.replicas === 1) {
      findings.push({
        id: `single-replica-${resourceLabel}`,
        resource: resourceLabel,
        severity: "info",
        category: "Reliability",
        title: "Deployment has replicas: 1",
        description: "A single replica causes downtime during node drains or rolling updates.",
        suggestion: "Set `replicas: 2` or higher and pair with a `PodDisruptionBudget`.",
      });
    }

    const podRunsAsNonRoot = podSpec.securityContext?.runAsNonRoot === true;
    const containers = [
      ...(podSpec.containers || []),
      ...(podSpec.initContainers || []),
    ];

    for (const c of containers) {
      const cName = c.name || "container";
      const cLabel = `${resourceLabel} (${cName})`;

      // Image tag check
      if (c.image && c.image !== "helm-value") {
        if (!c.image.includes(":") && !c.image.includes("@sha256:")) {
          findings.push({
            id: `no-tag-${cLabel}`,
            resource: cLabel,
            severity: "warning",
            category: "Reliability",
            title: `Image "${c.image}" has no explicit tag`,
            description: "Untagged images default to `:latest` and cause unpredictable rollouts.",
            suggestion: `Pin an immutable version tag, e.g. \`${c.image}:1.2.3\`.`,
          });
        } else if (c.image.endsWith(":latest")) {
          findings.push({
            id: `latest-tag-${cLabel}`,
            resource: cLabel,
            severity: "warning",
            category: "Reliability",
            title: `Image uses :latest tag (${c.image})`,
            description: "`:latest` makes rollbacks unreliable and can pull unexpected changes.",
            suggestion: "Pin a semantic version tag or image digest.",
          });
        }
      }

      // Resources check
      if (!c.resources?.requests?.cpu || !c.resources?.requests?.memory) {
        findings.push({
          id: `missing-requests-${cLabel}`,
          resource: cLabel,
          severity: "warning",
          category: "Resources",
          title: "Missing resources.requests (cpu / memory)",
          description: "Without requests, the scheduler cannot pack pods accurately and nodes risk overcommit.",
          suggestion: "Set `resources.requests.cpu` (e.g. `100m`) and `resources.requests.memory` (e.g. `128Mi`).",
        });
      }
      if (!c.resources?.limits?.memory) {
        findings.push({
          id: `missing-limits-${cLabel}`,
          resource: cLabel,
          severity: "warning",
          category: "Resources",
          title: "Missing resources.limits.memory",
          description: "A memory leak can trigger OOMKills for neighboring pods on the node.",
          suggestion: "Set `resources.limits.memory` (e.g. `256Mi`).",
        });
      }

      // SecurityContext checks
      if (c.securityContext?.privileged) {
        findings.push({
          id: `privileged-${cLabel}`,
          resource: cLabel,
          severity: "critical",
          category: "Security",
          title: "Container runs in privileged mode",
          description: "`privileged: true` grants near-root host access.",
          suggestion: "Remove `privileged: true` and drop unnecessary Linux capabilities.",
        });
      }
      if (!podRunsAsNonRoot && c.securityContext?.runAsNonRoot !== true) {
        findings.push({
          id: `non-root-${cLabel}`,
          resource: cLabel,
          severity: "critical",
          category: "Security",
          title: "runAsNonRoot is not set to true",
          description: "Containers may run as UID 0 unless `runAsNonRoot: true` is enforced.",
          suggestion: "Set `securityContext.runAsNonRoot: true` at the pod or container level.",
        });
      }
      if (profile === "restricted" && c.securityContext?.allowPrivilegeEscalation !== false) {
        findings.push({
          id: `priv-esc-${cLabel}`,
          resource: cLabel,
          severity: "warning",
          category: "Security",
          title: "allowPrivilegeEscalation is not explicitly false",
          description: "Processes could gain more privileges than their parent process.",
          suggestion: "Set `securityContext.allowPrivilegeEscalation: false`.",
        });
      }
      if (profile === "restricted" && c.securityContext?.readOnlyRootFilesystem !== true) {
        findings.push({
          id: `readonly-fs-${cLabel}`,
          resource: cLabel,
          severity: "info",
          category: "Security",
          title: "readOnlyRootFilesystem is not enabled",
          description: "Writable root filesystems make it easier for attackers to persist binaries.",
          suggestion: "Set `readOnlyRootFilesystem: true` and mount `emptyDir` for `/tmp` if needed.",
        });
      }

      // Probes (only for non-init containers on Workload kinds)
      const isWorkload = ["Deployment", "StatefulSet", "DaemonSet", "Pod"].includes(kind);
      const isInit = (podSpec.initContainers || []).includes(c);
      if (isWorkload && !isInit) {
        if (!c.livenessProbe || !c.readinessProbe) {
          findings.push({
            id: `probes-${cLabel}`,
            resource: cLabel,
            severity: "info",
            category: "Reliability",
            title: "Missing livenessProbe or readinessProbe",
            description: "Kubernetes needs probes to route traffic safely during rollouts and restart deadlocked pods.",
            suggestion: "Define both `readinessProbe` and `livenessProbe` (HTTP/TCP/exec).",
          });
        }
      }
    }
  }

  const penalty = findings.reduce((acc, f) => {
    if (f.severity === "critical") return acc + 20;
    if (f.severity === "warning") return acc + 10;
    return acc + 3;
  }, 0);
  const score = Math.max(0, 100 - penalty);
  const grade: K8sLintResult["grade"] =
    score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";

  return { resources, findings, score, grade, isHelmTemplate: isHelm };
}

export function autoFixKubernetesManifest(input: string): string {
  if (!input.trim()) return input;
  const { isHelm } = sanitizeHelmTemplate(input);
  if (isHelm) {
    // Minimal safe text-level fixes for Helm templates
    return input
      .replace(/apiVersion:\s*apps\/v1beta[12]/g, "apiVersion: apps/v1")
      .replace(/apiVersion:\s*extensions\/v1beta1/g, "apiVersion: apps/v1");
  }

  try {
    const docs = yaml.loadAll(input).filter((d) => d && typeof d === "object");
    const patched = docs.map((rawDoc) => {
      const doc = structuredClone(rawDoc) as K8sDoc & Record<string, unknown>;
      if (
        doc.apiVersion === "apps/v1beta1" ||
        doc.apiVersion === "apps/v1beta2" ||
        (doc.apiVersion === "extensions/v1beta1" && doc.kind === "Deployment")
      ) {
        doc.apiVersion = "apps/v1";
      }
      if (doc.apiVersion === "networking.k8s.io/v1beta1") {
        doc.apiVersion = "networking.k8s.io/v1";
      }

      const podSpec = doc.spec?.template?.spec || doc.spec;
      if (!podSpec) return doc;

      if (!podSpec.securityContext) podSpec.securityContext = {};
      podSpec.securityContext.runAsNonRoot = true;

      for (const c of podSpec.containers || []) {
        if (c.image && c.image.endsWith(":latest")) {
          c.image = c.image.replace(/:latest$/, ":1.0.0");
        }
        if (!c.securityContext) c.securityContext = {};
        c.securityContext.allowPrivilegeEscalation = false;
        c.securityContext.readOnlyRootFilesystem = true;
        c.securityContext.runAsNonRoot = true;

        if (!c.resources) c.resources = {};
        if (!c.resources.requests) {
          c.resources.requests = { cpu: "100m", memory: "128Mi" };
        }
        if (!c.resources.limits) {
          c.resources.limits = { cpu: "500m", memory: "256Mi" };
        }
      }
      return doc;
    });

    return patched.map((d) => yaml.dump(d, { lineWidth: 100 })).join("---\n");
  } catch {
    return input;
  }
}
