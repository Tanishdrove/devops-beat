import * as yaml from "js-yaml";

export interface IamRbacFinding {
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
  suggestion: string;
}

export interface IamRbacResult {
  kind: "aws-iam" | "k8s-rbac" | "unknown";
  findings: IamRbacFinding[];
  permissions: { subject: string; actions: string; resources: string; effect: string }[];
  parseError?: string;
}

function toArray(val: unknown): string[] {
  if (typeof val === "string") return [val];
  if (Array.isArray(val)) return val.map(String);
  return [];
}

export function analyzeIamOrRbac(input: string): IamRbacResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { kind: "unknown", findings: [], permissions: [] };
  }

  // Try JSON first (AWS IAM Policy)
  if (trimmed.startsWith("{")) {
    try {
      const doc = JSON.parse(trimmed) as { Statement?: unknown[] };
      const stmts = Array.isArray(doc.Statement) ? doc.Statement : [];
      const findings: IamRbacFinding[] = [];
      const permissions: IamRbacResult["permissions"] = [];

      stmts.forEach((raw, idx) => {
        const s = raw as Record<string, unknown>;
        const effect = String(s.Effect || "Allow");
        const actions = toArray(s.Action);
        const resources = toArray(s.Resource);
        const sid = String(s.Sid || `Statement#${idx + 1}`);

        permissions.push({
          subject: sid,
          actions: actions.join(", ") || "—",
          resources: resources.join(", ") || "—",
          effect,
        });

        if (effect === "Allow") {
          const hasAllActions = actions.some((a) => a === "*" || a.endsWith(":*"));
          const hasAllResources = resources.includes("*");
          if (actions.includes("*") && hasAllResources) {
            findings.push({
              severity: "critical",
              title: `${sid}: Full Admin Wildcard ("Action": "*", "Resource": "*")`,
              description: "Grants unrestricted access to every AWS service and resource.",
              suggestion: "Scope `Action` to specific API calls and `Resource` to exact ARNs.",
            });
          } else if (hasAllActions) {
            findings.push({
              severity: "warning",
              title: `${sid}: Overly broad wildcard Action (${actions.filter((a) => a.includes("*")).join(", ")})`,
              description: "Service-wide `:*` wildcards often include destructive delete/modify actions.",
              suggestion: "List only the required read/write actions.",
            });
          }
          if (hasAllResources && !actions.includes("*")) {
            findings.push({
              severity: "warning",
              title: `${sid}: Wildcard Resource "*"`,
              description: "Applying permissions to `*` affects all resources in the account.",
              suggestion: "Restrict `Resource` to specific bucket, table, or role ARNs.",
            });
          }
          if (actions.some((a) => /iam:PassRole|sts:AssumeRole/i.test(a)) && hasAllResources) {
            findings.push({
              severity: "critical",
              title: `${sid}: Unrestricted ${actions.find((a) => /PassRole|AssumeRole/i.test(a))}`,
              description: "Unrestricted `iam:PassRole` or `sts:AssumeRole` on `*` enables privilege escalation.",
              suggestion: "Limit `Resource` to specific role ARNs.",
            });
          }
        }
      });

      return { kind: "aws-iam", findings, permissions };
    } catch (err) {
      return {
        kind: "aws-iam",
        findings: [],
        permissions: [],
        parseError: err instanceof Error ? err.message : "Invalid JSON",
      };
    }
  }

  // Otherwise try YAML (Kubernetes Role / ClusterRole)
  try {
    const doc = yaml.load(trimmed) as Record<string, unknown> | null;
    if (!doc || typeof doc !== "object") {
      return { kind: "unknown", findings: [], permissions: [], parseError: "Invalid YAML" };
    }
    const rules = Array.isArray(doc.rules) ? doc.rules : [];
    const findings: IamRbacFinding[] = [];
    const permissions: IamRbacResult["permissions"] = [];

    rules.forEach((raw, idx) => {
      const r = raw as Record<string, unknown>;
      const verbs = toArray(r.verbs);
      const resources = toArray(r.resources);
      const apiGroups = toArray(r.apiGroups);

      permissions.push({
        subject: `Rule#${idx + 1} (${apiGroups.map((g) => g || '""').join(",")})`,
        actions: verbs.join(", ") || "—",
        resources: resources.join(", ") || "—",
        effect: "Allow",
      });

      if (verbs.includes("*") || resources.includes("*")) {
        findings.push({
          severity: "critical",
          title: `Rule#${idx + 1}: Wildcard RBAC permission (verbs/resources "*")`,
          description: "Wildcards in Kubernetes RBAC violate least privilege.",
          suggestion: "Replace `*` with explicit verbs (`get`, `list`, `watch`) and resource names.",
        });
      }
      if (
        resources.includes("secrets") &&
        verbs.some((v) => ["get", "list", "watch", "*"].includes(v))
      ) {
        findings.push({
          severity: "warning",
          title: `Rule#${idx + 1}: Grants read access to Kubernetes Secrets`,
          description: "Pods with `secrets` read access can read tokens and credentials in the namespace.",
          suggestion: "Restrict via `resourceNames` to only the specific secret needed.",
        });
      }
      if (resources.includes("pods/exec")) {
        findings.push({
          severity: "warning",
          title: `Rule#${idx + 1}: Grants pods/exec access`,
          description: "Allows interactive shell execution inside running containers.",
          suggestion: "Remove `pods/exec` unless strictly required for debugging roles.",
        });
      }
    });

    return { kind: "k8s-rbac", findings, permissions };
  } catch (err) {
    return {
      kind: "k8s-rbac",
      findings: [],
      permissions: [],
      parseError: err instanceof Error ? err.message : "Invalid YAML",
    };
  }
}
