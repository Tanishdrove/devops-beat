import { describe, expect, it } from "vitest";
import { analyzeTerraformPlan } from "@/lib/analyzers/terraformPlan";
import { envToGhSecretCli, envToK8sSecretYaml } from "@/lib/crypto/envExport";
import { decodeJwt, verifyHmacJwt } from "@/lib/tools/certJwt";
import { generatePostmortemMarkdown } from "@/lib/tools/postmortem";
import { analyzeIamOrRbac } from "@/lib/analyzers/iamRbac";
import { calculateSloBudget } from "@/lib/tools/slo";
import { generateNginxConfig, generateSystemdUnit } from "@/lib/tools/configGen";
import { runDevopsRegex } from "@/lib/tools/regexLog";
import { exportInfraToMermaid, INFRA_TEMPLATES } from "@/lib/tools/infraDiagram";
import { analyzeDockerfile, autoFixDockerfile } from "@/lib/analyzers/dockerfile";
import {
  autoFixKubernetesManifest,
  lintKubernetesManifest,
} from "@/lib/analyzers/kubernetes";
import {
  applyDevSecOpsToIR,
  parsePipeline,
  serializePipeline,
} from "@/lib/cicd/converter";
import { analyzeCron } from "@/lib/tools/cron";
import { decodeShared, encodeShared } from "@/lib/share";
import { detectLanguage, highlightLine } from "@/lib/highlight";
import {
  decodeStatelessEnvelope,
  encodeStatelessEnvelope,
} from "@/lib/crypto/secret";
import {
  checkVpnOverlap,
  planVpcSubnets,
  suggestNextFreeCidr,
  validateCustomSubnet,
} from "@/lib/tools/cidr";

describe("Dockerfile Analyzer", () => {
  it("flags :latest, root user, and cache-busting COPY . .", () => {
    const df = `FROM node:latest
WORKDIR /app
COPY . .
RUN npm install
CMD ["npm", "start"]`;
    const res = analyzeDockerfile(df);
    expect(res.findings.some((f) => f.id === "latest-tag")).toBe(true);
    expect(res.findings.some((f) => f.id === "root-user")).toBe(true);
    expect(res.findings.some((f) => f.id === "cache-busting-copy")).toBe(true);
    expect(res.score).toBeLessThan(80);
  });

  it("autoFixDockerfile adds non-root USER and pins :latest", () => {
    const df = `FROM node:latest\nADD . .\nCMD ["node", "server.js"]`;
    const fixed = autoFixDockerfile(df);
    expect(fixed).toContain("FROM node:20-alpine");
    expect(fixed).toContain("COPY . .");
    expect(fixed).toContain("USER app");
  });

  it("catches Dockerfile instruction typos, lowercase keywords, and multiple CMDs", () => {
    const broken = `from node:20-alpine
WORKDR /app
COPI . .
CMD ["npm", "start"]
CMD ["node", "index.js"]`;
    const res = analyzeDockerfile(broken);
    expect(res.findings.some((f) => f.title.includes('did you mean "WORKDIR"'))).toBe(true);
    expect(res.findings.some((f) => f.title.includes('did you mean "COPY"'))).toBe(true);
    expect(res.findings.some((f) => f.title.includes("should be UPPERCASE"))).toBe(true);
    expect(res.findings.some((f) => f.title.includes("Multiple CMD"))).toBe(true);
  });

  it("catches unclosed brackets and invalid JSON exec-form in CMD/ENTRYPOINT", () => {
    const broken = `FROM node:20-alpine\nEXPOSE 99999\nCMD ["npm", "start"\nsdfsd\nsfds`;
    const res = analyzeDockerfile(broken);
    expect(
      res.findings.some((f) => f.title.includes("Invalid JSON exec-form syntax"))
    ).toBe(true);
    expect(
      res.findings.some((f) => f.title.includes("Invalid EXPOSE port"))
    ).toBe(true);
    expect(
      res.findings.some((f) => f.title.includes('Unknown Dockerfile instruction: "sdfsd"'))
    ).toBe(true);
  });
});

describe("Kubernetes / Helm Linter", () => {
  it("flags deprecated APIs and respects Helm templates", () => {
    const manifest = `apiVersion: apps/v1beta1
kind: Deployment
metadata:
  name: {{ include "app.name" . }}
spec:
  template:
    spec:
      containers:
        - name: api
          image: myorg/api:latest`;
    const res = lintKubernetesManifest(manifest, "restricted");
    expect(res.isHelmTemplate).toBe(true);
    expect(res.findings.some((f) => f.category === "Deprecation")).toBe(true);
    expect(res.findings.some((f) => f.title.includes(":latest"))).toBe(true);
  });

  it("autoFixKubernetesManifest upgrades apiVersion and injects securityContext", () => {
    const manifest = `apiVersion: apps/v1beta1
kind: Deployment
metadata:
  name: web
spec:
  template:
    spec:
      containers:
        - name: web
          image: nginx:latest`;
    const fixed = autoFixKubernetesManifest(manifest);
    expect(fixed).toContain("apiVersion: apps/v1");
    expect(fixed).toContain("runAsNonRoot: true");
    expect(fixed).toContain("allowPrivilegeEscalation: false");
    expect(fixed).toContain("nginx:1.0.0");
  });

  it("detects key typos, wrong kind casing, and misplaced containers", () => {
    const broken = `apiversion: apps/v1
kind: deployment
metadata:
  name: broken-app
spec:
  replica: 2
  containers:
    - name: app
      image: nginx:1.25`;
    const res = lintKubernetesManifest(broken, "restricted");
    expect(res.findings.some((f) => f.title.includes("apiversion"))).toBe(true);
    expect(res.findings.some((f) => f.title.includes("replica"))).toBe(true);
    expect(res.findings.some((f) => f.title.includes('Unknown kind "deployment"'))).toBe(
      true
    );
  });
});

describe("CI/CD Converter & DAG", () => {
  it("parses Bitbucket parallel steps and computes critical path", () => {
    const bb = `image: node:22-alpine
pipelines:
  default:
    - parallel:
        - step:
            name: Lint
            script:
              - npm run lint
        - step:
            name: Test
            script:
              - npm test
    - step:
        name: Deploy
        script:
          - helm upgrade app ./chart`;
    const ir = parsePipeline(bb, "bitbucket");
    expect(ir.jobs).toHaveLength(3);
    expect(ir.criticalPath.length).toBe(2);
    const azureOut = serializePipeline(ir, "azure");
    expect(azureOut).toContain("HelmDeploy@0");
  });

  it("parses Azure DevOps stages with Marketplace tasks", () => {
    const az = `trigger: [main]
stages:
  - stage: Build
    jobs:
      - job: docker
        steps:
          - task: Docker@2
            inputs:
              command: buildAndPush`;
    const ir = parsePipeline(az, "azure");
    expect(ir.jobs[0].steps[0]).toContain("Docker@2 (buildAndPush)");
  });

  it("injects DevSecOps gates and private infra runners across platforms", () => {
    const gh = `name: CI
on: [push]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: docker build -t app .
  deploy:
    needs: [build]
    runs-on: ubuntu-latest
    steps:
      - run: helm upgrade app ./chart`;
    const ir = parsePipeline(gh, "github");
    const secured = applyDevSecOpsToIR(ir, {
      gates: ["gitleaks", "trivy"],
      privateInfra: true,
    });
    expect(secured.jobs.some((j) => j.id === "sec_gitleaks")).toBe(true);
    expect(secured.jobs.some((j) => j.id === "sec_trivy")).toBe(true);
    const out = serializePipeline(secured, "github", {
      gates: ["gitleaks", "trivy"],
      privateInfra: true,
    });
    expect(out).toContain("self-hosted");
    expect(out).toContain("gitleaks detect");
    expect(out).toContain("trivy image");
  });
});

describe("Cron & systemd Debugger", () => {
  it("computes next runs and systemd OnCalendar", () => {
    const res = analyzeCron("*/15 * * * 1-5", 5, new Date("2026-01-05T10:00:00Z"));
    expect(res.valid).toBe(true);
    expect(res.nextRuns).toHaveLength(5);
    expect(res.systemdOnCalendar).toContain("0/15");
  });

  it("rejects invalid cron expressions", () => {
    const res = analyzeCron("invalid cron");
    expect(res.valid).toBe(false);
  });
});

describe("VPC CIDR Planner", () => {
  it("carves 9 AZ-scoped subnets for AWS with 5 reserved IPs", () => {
    const plan = planVpcSubnets("10.0.0.0/16", 3, 4, "aws");
    expect(plan.error).toBeUndefined();
    expect(plan.subnets).toHaveLength(9);
    expect(plan.subnets[0].cidr).toBe("10.0.0.0/20");
    expect(plan.subnets[0].usableIps).toBe(4091);
    expect(plan.terraformLocals).toContain("public_subnets");
  });

  it("carves 3 regional subnets for GCP with 4 reserved IPs", () => {
    const plan = planVpcSubnets("10.0.0.0/16", 3, 4, "gcp");
    expect(plan.error).toBeUndefined();
    expect(plan.subnets).toHaveLength(3);
    expect(plan.subnets[0].usableIps).toBe(4092);
  });

  it("validates custom subnets against overlaps and suggests next free CIDR", () => {
    const plan = planVpcSubnets("10.0.0.0/16", 3, 4, "aws");
    const next = suggestNextFreeCidr("10.0.0.0/16", plan.subnets, 4);
    expect(next).toBe("10.0.144.0/20");

    const overlap = validateCustomSubnet(
      "10.0.0.0/16",
      { name: "bad", tier: "Private", az: "az-a", cidr: "10.0.0.0/24" },
      plan.subnets,
      "aws"
    );
    expect(overlap.error).toContain("overlaps");

    const valid = validateCustomSubnet(
      "10.0.0.0/16",
      { name: "eks-pods", tier: "Private", az: "az-a", cidr: next },
      plan.subnets,
      "aws"
    );
    expect(valid.subnet?.cidr).toBe("10.0.144.0/20");
  });

  it("detects Site-to-Site VPN on-premises CIDR overlaps", () => {
    const bad = checkVpnOverlap("10.0.0.0/16", "10.0.50.0/24");
    expect(bad.valid).toBe(false);
    expect(bad.error).toContain("Overlap");

    const ok = checkVpnOverlap("10.0.0.0/16", "192.168.100.0/24");
    expect(ok.valid).toBe(true);
  });
});

describe("Terraform Plan & Drift Analyzer", () => {
  it("detects out-of-band drift and forced replacements", () => {
    const plan = `Note: Objects have changed outside of Terraform
  # aws_security_group.api has changed
  ~ resource "aws_security_group" "api" {
      ~ ingress = []
    }
Terraform will perform the following actions:
  # aws_db_instance.prod must be replaced
-/+ resource "aws_db_instance" "prod" {
      ~ engine_version = "14" -> "16" # forces replacement
    }`;
    const res = analyzeTerraformPlan(plan);
    expect(res.drift).toBe(1);
    expect(res.replace).toBe(1);
    expect(res.riskLevel).toBe("critical");
  });
});

describe(".env Secret Exporters", () => {
  it("converts .env to base64 K8s Secret YAML and gh secret set CLI", () => {
    const env = `DB_PASS="s3cr3t"\n# comment\nAPI_KEY=abc123`;
    const k8s = envToK8sSecretYaml(env);
    expect(k8s).toContain("kind: Secret");
    expect(k8s).toContain("DB_PASS: czNjcjN0");
    const gh = envToGhSecretCli(env);
    expect(gh).toContain("gh secret set DB_PASS --body 's3cr3t'");
    expect(gh).toContain("gh secret set API_KEY --body 'abc123'");
  });
});

describe("Cert/JWT Decoder & Postmortem Builder", () => {
  it("decodes JWT claims, warns on alg:none, and verifies HS256 signatures", async () => {
    const hdr = btoa(JSON.stringify({ alg: "none", typ: "JWT" })).replace(/=/g, "");
    const pay = btoa(JSON.stringify({ sub: "ops", exp: 1924991999 })).replace(/=/g, "");
    const res = decodeJwt(`${hdr}.${pay}.sig`);
    expect(res.valid).toBe(true);
    expect(res.payload?.sub).toBe("ops");
    expect(res.warnings.some((w) => w.includes("alg: none"))).toBe(true);
    const badVerify = await verifyHmacJwt(`${hdr}.${pay}.sig`, "secret");
    expect(badVerify).toBe("unsupported");
  });

  it("generates Markdown postmortem with timeline and action items", () => {
    const md = generatePostmortemMarkdown({
      title: "DB Outage",
      severity: "SEV-1",
      status: "Resolved",
      duration: "15m",
      impact: "Checkout down",
      rootCause: "Pool exhausted",
      whys: ["Pool limit too low"],
      timeline: [{ time: "10:00", event: "Alert fired" }],
      actionItems: [{ owner: "@sre", task: "Increase pool", priority: "P0" }],
    });
    expect(md).toContain("# Incident Postmortem: DB Outage");
    expect(md).toContain("`SEV-1`");
    expect(md).toContain("**[P0]** Increase pool");
  });
});

describe("IAM/RBAC, SLO, ConfigGen & Regex Tools", () => {
  it("flags wildcard AWS IAM policies and K8s RBAC secrets", () => {
    const iam = analyzeIamOrRbac(
      JSON.stringify({
        Statement: [{ Effect: "Allow", Action: "*", Resource: "*" }],
      })
    );
    expect(iam.kind).toBe("aws-iam");
    expect(iam.findings.some((f) => f.severity === "critical")).toBe(true);

    const rbac = analyzeIamOrRbac(
      `kind: Role\nrules:\n  - apiGroups: [""]\n    resources: ["secrets"]\n    verbs: ["get", "*"]`
    );
    expect(rbac.kind).toBe("k8s-rbac");
    expect(rbac.findings.length).toBeGreaterThanOrEqual(2);
  });

  it("calculates SLO downtime budgets and Prometheus alert YAML", () => {
    const res = calculateSloBudget(99.9, "checkout");
    expect(res.monthlyDowntime).toBe("43m 12s");
    expect(res.prometheusAlertYaml).toContain("checkout_HighErrorBudgetBurnFast");
  });

  it("generates hardened Nginx and systemd configs", () => {
    const nginx = generateNginxConfig({
      domain: "api.test.io",
      upstreamPort: 8080,
      enableTls: true,
      enableWebSockets: true,
      enableSecurityHeaders: true,
      rateLimitRps: 10,
    });
    expect(nginx).toContain("listen 443 ssl http2");
    expect(nginx).toContain("proxy_pass http://127.0.0.1:8080");

    const unit = generateSystemdUnit({
      serviceName: "api",
      description: "API",
      user: "app",
      workingDir: "/opt/api",
      execStart: "/usr/bin/node index.js",
      hardened: true,
    });
    expect(unit).toContain("NoNewPrivileges=true");
    expect(unit).toContain("ProtectSystem=strict");
  });

  it("extracts named capture groups from logs via regex", () => {
    const res = runDevopsRegex(
      String.raw`(?<ip>\d+\.\d+\.\d+\.\d+) (?<code >\d{3})`.replace("code >", "code>"),
      "g",
      "10.0.0.5 502"
    );
    expect(res.valid).toBe(true);
    expect(res.matches[0]?.groups?.ip).toBe("10.0.0.5");
  });

  it("exports Cloud Infra template to Mermaid flowchart", () => {
    const tpl = INFRA_TEMPLATES["AWS 3-Tier Web"];
    const mmd = exportInfraToMermaid(tpl.nodes, tpl.edges);
    expect(mmd).toContain("flowchart LR");
    expect(mmd).toContain("Amazon EKS");
    expect(mmd).toContain("n1 -->|HTTPS| n2");
  });
});

describe("Shareable links", () => {
  it("round-trips multi-line unicode text through the URL hash", () => {
    const text = "FROM node:20-alpine\nCMD [\"npm\", \"start\"] # café ✓\n";
    const hash = encodeShared("dockerfile", text);
    expect(hash.startsWith("#s=dockerfile:")).toBe(true);
    expect(hash.slice("#s=dockerfile:".length)).not.toMatch(/[+/=]/);
    expect(decodeShared("dockerfile", hash)).toBe(text);
  });

  it("ignores hashes meant for another tool or invalid data", () => {
    const hash = encodeShared("k8s", "kind: Pod");
    expect(decodeShared("dockerfile", hash)).toBeNull();
    expect(decodeShared("k8s", "#s=k8s:%%%not-base64")).toBeNull();
    expect(decodeShared("k8s", "")).toBeNull();
  });
});

describe("Syntax highlighting", () => {
  it("detects language from filename or label", () => {
    expect(detectLanguage("Dockerfile")).toBe("dockerfile");
    expect(detectLanguage("manifest.yaml")).toBe("yaml");
    expect(detectLanguage("policy.json")).toBe("json");
    expect(detectLanguage("terraform plan output")).toBe("terraform");
  });

  it("tokenizes Dockerfile instructions and YAML keys", () => {
    const dfTokens = highlightLine('FROM node:20-alpine', "dockerfile");
    expect(dfTokens.some((t) => t.text === "FROM" && t.cls?.includes("text-sky-400"))).toBe(true);

    const yamlTokens = highlightLine("  replicas: 3", "yaml");
    expect(yamlTokens.some((t) => t.text === "replicas" && t.cls?.includes("text-emerald-400"))).toBe(true);
    expect(yamlTokens.some((t) => t.text === "3" && t.cls?.includes("text-purple-400"))).toBe(true);
  });
});

describe("Stateless secret envelope", () => {
  it("round-trips encrypted payload, expiry, and urlKey", () => {
    const payload = {
      ciphertext: "abcDEF123_-",
      iv: "iv123_-",
      hasPassphrase: true,
      salt: "salt99",
      format: "env" as const,
    };
    const expiresAt = 1893456000000;
    const encoded = encodeStatelessEnvelope(payload, expiresAt, "keyXYZ");
    const decoded = decodeStatelessEnvelope(`#${encoded}`);
    expect(decoded).toEqual({ payload, expiresAt, urlKey: "keyXYZ" });
    expect(decodeStatelessEnvelope("#bad")).toBeNull();
  });
});
