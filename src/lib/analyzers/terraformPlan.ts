export type TfAction = "create" | "update" | "replace" | "destroy" | "drift" | "read";

export interface TfResourceChange {
  address: string;
  resourceType: string;
  action: TfAction;
  risk: "critical" | "warning" | "info";
  changes: string[];
  forcesReplacement: boolean;
}

export interface TfPlanSummary {
  create: number;
  update: number;
  replace: number;
  destroy: number;
  drift: number;
  riskLevel: "critical" | "warning" | "safe";
  resources: TfResourceChange[];
}

function stripAnsi(str: string): string {
  return str.replace(/\x1b\[[0-9;]*m/g, "");
}

export function analyzeTerraformPlan(rawInput: string): TfPlanSummary {
  const input = stripAnsi(rawInput);
  if (!input.trim()) {
    return {
      create: 0,
      update: 0,
      replace: 0,
      destroy: 0,
      drift: 0,
      riskLevel: "safe",
      resources: [],
    };
  }

  const lines = input.split(/\r?\n/);
  const resources: TfResourceChange[] = [];
  let inDriftSection = false;
  let current: TfResourceChange | null = null;

  const flushCurrent = () => {
    if (current) {
      resources.push(current);
      current = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (/Objects have changed outside of Terraform/i.test(line)) {
      flushCurrent();
      inDriftSection = true;
      continue;
    }

    if (/Terraform will perform the following actions:/i.test(line)) {
      flushCurrent();
      inDriftSection = false;
      continue;
    }

    // Match resource header lines like:
    //   # aws_instance.web will be created
    //   # aws_db_instance.main must be replaced
    //   # aws_security_group.api has changed
    const headerMatch = line.match(
      /^\s*#\s+([^\s]+)\s+(will be created|will be updated in-place|must be replaced|will be destroyed|has changed|will be read during apply)/i
    );

    if (headerMatch) {
      flushCurrent();
      const address = headerMatch[1];
      const phrase = headerMatch[2].toLowerCase();
      const resourceType = address.split(".")[0] || "resource";

      let action: TfAction = "update";
      let risk: TfResourceChange["risk"] = "info";

      if (phrase.includes("has changed") || inDriftSection) {
        action = "drift";
        risk = "warning";
      } else if (phrase.includes("must be replaced")) {
        action = "replace";
        risk = "critical";
      } else if (phrase.includes("will be destroyed")) {
        action = "destroy";
        risk = "critical";
      } else if (phrase.includes("will be updated")) {
        action = "update";
        risk = "warning";
      } else if (phrase.includes("will be created")) {
        action = "create";
        risk = "info";
      } else if (phrase.includes("will be read")) {
        action = "read";
        risk = "info";
      }

      current = {
        address,
        resourceType,
        action,
        risk,
        changes: [],
        forcesReplacement: action === "replace",
      };
      continue;
    }

    if (current) {
      const trimmed = line.trim();
      if (/^Plan:\s*\d+\s+to add/i.test(trimmed)) {
        flushCurrent();
        continue;
      }
      if (/forces replacement/i.test(trimmed)) {
        current.forcesReplacement = true;
      }
      // Capture attribute diff lines (+, -, ~, -/+)
      if (
        /^([+\-~]|-\/\+)\s+/.test(trimmed) &&
        !/^([+\-~]|-\/\+)\s+(resource|data)\s+"/.test(trimmed) &&
        current.changes.length < 15
      ) {
        current.changes.push(trimmed);
      }
    }
  }

  flushCurrent();

  const create = resources.filter((r) => r.action === "create").length;
  const update = resources.filter((r) => r.action === "update").length;
  const replace = resources.filter((r) => r.action === "replace").length;
  const destroy = resources.filter((r) => r.action === "destroy").length;
  const drift = resources.filter((r) => r.action === "drift").length;

  const riskLevel: TfPlanSummary["riskLevel"] =
    replace > 0 || destroy > 0
      ? "critical"
      : drift > 0 || update > 0
      ? "warning"
      : "safe";

  return {
    create,
    update,
    replace,
    destroy,
    drift,
    riskLevel,
    resources,
  };
}
