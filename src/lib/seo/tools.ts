import type { ToolId } from "@/components/Navbar";

export type SeoToolId = Exclude<ToolId, "home">;

export interface ToolSeo {
  id: SeoToolId;
  slug: string;
  name: string;
  metaTitle: string;
  description: string;
  h1: string;
  intro: string;
  features: string[];
  faqs: { q: string; a: string }[];
  keywords: string[];
}

export const TOOL_SEO: ToolSeo[] = [
  {
    id: "secrets",
    slug: "secure-env-secret-sharer",
    name: "Secret Sharer",
    metaTitle: "Secure .env & Secret Sharer — Burn After Reading Links",
    description:
      "Share .env files, kubeconfigs and SSH keys with client-side AES-256 encryption, optional passphrase, expiry and burn-after-reading links. Zero-knowledge, free.",
    h1: "Zero-Knowledge .env & Secret Sharer",
    intro:
      "Send secrets to teammates without pasting them into chat. Everything is encrypted in your browser with AES-256-GCM before upload, so the server never sees the plaintext or the key.",
    features: [
      "Client-side AES-256-GCM encryption — the key stays in the URL fragment",
      "Burn-after-reading or keep-until-expiry links with mandatory expiry",
      "Optional passphrase with a one-click random passphrase generator",
      "Formats for .env files, kubeconfigs and SSH keys, plus .env → Kubernetes Secret / GitHub / Azure Key Vault converters",
    ],
    faqs: [
      {
        q: "Can the server read my secrets?",
        a: "No. Encryption and decryption happen in your browser. Only ciphertext is stored, and the decryption key lives in the link fragment which is never sent to the server.",
      },
      {
        q: "What does burn after reading mean?",
        a: "The link works once. After the first successful view, the encrypted data is deleted. You can alternatively create a link that stays valid until its expiry time.",
      },
      {
        q: "Is it safe to share SSH keys and kubeconfigs?",
        a: "It is much safer than chat or email, especially with a passphrase and a short expiry. Rotate long-lived credentials after sharing whenever possible.",
      },
    ],
    keywords: [
      "share env file securely",
      "burn after reading secret",
      "encrypted secret sharing",
      "share kubeconfig",
      "zero knowledge secret sharing",
    ],
  },
  {
    id: "cicd",
    slug: "ci-cd-pipeline-converter",
    name: "CI/CD Pipeline Converter",
    metaTitle: "CI/CD Pipeline Converter & DAG Visualizer — GitHub Actions, GitLab, Jenkins",
    description:
      "Convert pipelines between GitHub Actions, GitLab CI, Jenkinsfile, Bitbucket Pipelines and Azure DevOps. Visualize job dependencies, critical path and add DevSecOps gates.",
    h1: "CI/CD Pipeline Converter & DAG Visualizer",
    intro:
      "Paste a pipeline, pick a target platform and get an equivalent file back. See the job graph, spot the critical path and add security scanning steps in one click.",
    features: [
      "Convert between GitHub Actions, GitLab CI, Jenkinsfile, Bitbucket Pipelines and Azure DevOps",
      "Interactive DAG with critical-path bottleneck highlighting",
      "DevSecOps gates: Gitleaks, Trivy and more, plus private/self-hosted runner mode",
      "Monthly runner minutes and cost estimator",
    ],
    faqs: [
      {
        q: "Which CI/CD platforms are supported?",
        a: "GitHub Actions, GitLab CI, Jenkins declarative pipelines, Bitbucket Pipelines and Azure DevOps Pipelines, including common marketplace tasks.",
      },
      {
        q: "Is my pipeline uploaded anywhere?",
        a: "No. Parsing and conversion run entirely in your browser.",
      },
      {
        q: "Will the converted pipeline run as is?",
        a: "It is a strong starting point. Platform-specific features may need a manual review before you commit the result.",
      },
    ],
    keywords: [
      "convert github actions to gitlab ci",
      "jenkinsfile to github actions",
      "ci cd pipeline visualizer",
      "azure devops pipeline converter",
    ],
  },
  {
    id: "dockerfile",
    slug: "dockerfile-linter",
    name: "Dockerfile Analyzer",
    metaTitle: "Free Dockerfile Linter & Best-Practice Analyzer (Online)",
    description:
      "Lint your Dockerfile online: layer caching order, multi-stage builds, image size, non-root user, healthchecks, typos and syntax errors. Runs in your browser, no upload.",
    h1: "Dockerfile Best-Practice Analyzer & Linter",
    intro:
      "Paste a Dockerfile and get instant feedback on caching, image bloat, security and mistakes such as unknown instructions, broken JSON arrays or invalid ports.",
    features: [
      "Layer caching and multi-stage build recommendations",
      "Security checks: root user, hardcoded secrets, latest tags",
      "Syntax checks for typos, JSON exec form, EXPOSE ports and missing FROM",
      "Auto-fix suggestions and a generated .dockerignore",
    ],
    faqs: [
      {
        q: "Does it catch typos in instructions?",
        a: "Yes. Unknown or misspelled instructions and stray lines are flagged with a suggested fix.",
      },
      {
        q: "Does my Dockerfile leave my computer?",
        a: "No. The analysis runs locally in your browser.",
      },
      {
        q: "How is the grade calculated?",
        a: "Findings are weighted by severity (critical, warning, info) and combined into an A–F score with a short summary.",
      },
    ],
    keywords: [
      "dockerfile linter online",
      "dockerfile best practices",
      "hadolint alternative online",
      "dockerfile analyzer",
    ],
  },
  {
    id: "kubernetes",
    slug: "kubernetes-yaml-linter",
    name: "Kubernetes & Helm Linter",
    metaTitle: "Kubernetes YAML & Helm Manifest Linter — Security & Best Practices",
    description:
      "Validate Kubernetes and Helm YAML online: missing resource limits, runAsNonRoot, latest image tags, deprecated API versions and typos. Private, runs in your browser.",
    h1: "Kubernetes & Helm Manifest Linter",
    intro:
      "Paste a manifest and catch missing requests and limits, privileged containers, deprecated APIs and field typos before they reach your cluster.",
    features: [
      "Security checks: runAsNonRoot, privileged, host namespaces, capabilities",
      "Reliability checks: probes, resource requests/limits, replicas",
      "Deprecated API version detection and unknown-field typo detection",
      "Works with multi-document YAML and rendered Helm output",
    ],
    faqs: [
      {
        q: "Will it find a typo in a field name?",
        a: "Yes. Unknown or misspelled fields in common workloads are flagged with a suggestion.",
      },
      {
        q: "Can I lint Helm charts?",
        a: "Paste the rendered output of helm template and it will be linted like any manifest.",
      },
      {
        q: "Does it replace kubeconform or kube-linter?",
        a: "It is a fast browser-based check. Keep a full linter in CI for complete schema validation.",
      },
    ],
    keywords: [
      "kubernetes yaml validator",
      "helm chart linter online",
      "kubernetes security checker",
      "k8s manifest lint",
    ],
  },
  {
    id: "cron",
    slug: "cron-expression-explainer",
    name: "Cron & systemd Debugger",
    metaTitle: "Cron Expression Explainer & systemd OnCalendar Converter",
    description:
      "Explain cron expressions in plain English, preview the next run times and convert to systemd OnCalendar timers. Free and runs in your browser.",
    h1: "Cron Expression Debugger & systemd Timer Converter",
    intro:
      "Check when a cron job will really run. See the next executions, catch invalid expressions and generate an equivalent systemd timer.",
    features: [
      "Human-readable explanation of any cron expression",
      "Next run times in your time zone",
      "systemd OnCalendar conversion",
      "Clear errors for invalid expressions",
    ],
    faqs: [
      {
        q: "Does it support 5-field cron?",
        a: "Yes, the standard minute, hour, day of month, month and day of week format.",
      },
      {
        q: "What is OnCalendar?",
        a: "It is the scheduling syntax used by systemd timers, which can replace cron on modern Linux systems.",
      },
      {
        q: "Which time zone is used?",
        a: "Next-run previews use your browser's local time zone.",
      },
    ],
    keywords: [
      "cron expression explainer",
      "cron to systemd timer",
      "next cron run time",
      "crontab validator",
    ],
  },
  {
    id: "cidr",
    slug: "vpc-cidr-subnet-planner",
    name: "VPC CIDR Planner",
    metaTitle: "VPC CIDR & Subnet Planner for AWS, Azure and GCP",
    description:
      "Plan VPC and VNet subnets across AWS, Azure and GCP: split CIDR blocks, see usable IPs with provider reserved addresses, avoid overlaps and export Terraform.",
    h1: "Multi-Cloud VPC CIDR & Subnet Planner",
    intro:
      "Carve a network into public, private and database subnets across availability zones. The planner knows each cloud's reserved IP rules and flags overlaps.",
    features: [
      "AWS, Azure and GCP reserved-address aware usable IP counts",
      "Custom subnets with overlap validation and next-free-CIDR suggestions",
      "Visual network diagram",
      "Terraform locals export",
    ],
    faqs: [
      {
        q: "How many IPs does AWS reserve per subnet?",
        a: "AWS reserves 5 addresses in every subnet. Azure also reserves 5 and GCP reserves 4.",
      },
      {
        q: "Can I add my own subnets?",
        a: "Yes. Add custom subnets and the planner validates them against existing ranges.",
      },
      {
        q: "Does it export Terraform?",
        a: "Yes, it generates Terraform locals for the planned subnets.",
      },
    ],
    keywords: [
      "vpc cidr calculator",
      "subnet planner aws azure gcp",
      "cidr overlap checker",
      "terraform subnets generator",
    ],
  },
  {
    id: "terraform",
    slug: "terraform-plan-analyzer",
    name: "Terraform Plan Analyzer",
    metaTitle: "Terraform Plan Analyzer & Drift Detector — Paste terraform plan Output",
    description:
      "Paste terraform plan output to see what will be created, changed or destroyed, spot drift and risky replacements, and get a readable summary. Runs in your browser.",
    h1: "Terraform Plan Analyzer & Drift Detector",
    intro:
      "Turn a long terraform plan into a clear summary. See drift, forced replacements and destructive changes at a glance.",
    features: [
      "Create, update, replace and destroy counts",
      "Drift detection: what changed outside Terraform",
      "Highlights risky replacements and deletions",
      "Attribute-level before and after view",
    ],
    faqs: [
      {
        q: "What is Terraform drift?",
        a: "Drift is when real infrastructure differs from your Terraform state, usually because of manual changes.",
      },
      {
        q: "Is my plan output private?",
        a: "Yes. It is analyzed locally in your browser and never uploaded.",
      },
      {
        q: "Which format is supported?",
        a: "The human-readable text output of terraform plan.",
      },
    ],
    keywords: [
      "terraform plan viewer",
      "terraform drift detection",
      "terraform plan summary",
      "terraform plan analyzer",
    ],
  },
  {
    id: "certjwt",
    slug: "jwt-and-ssl-certificate-decoder",
    name: "SSL Cert & JWT Decoder",
    metaTitle: "JWT Decoder & X.509 SSL Certificate Decoder — Private & Client-Side",
    description:
      "Decode JWTs and PEM certificates in your browser: claims, expiry, issuer, SANs and HMAC signature verification. Nothing is uploaded.",
    h1: "JWT & X.509 SSL Certificate Decoder",
    intro:
      "Inspect tokens and certificates safely. Check expiry, issuer, subject alternative names and verify HS256 signatures without sending anything to a server.",
    features: [
      "Decode JWT header and claims with human-readable dates",
      "HMAC signature verification using Web Crypto",
      "X.509 PEM certificate details: subject, issuer, validity, SANs",
      "Copy claims in one click",
    ],
    faqs: [
      {
        q: "Is it safe to paste a production JWT?",
        a: "Decoding happens locally in your browser. Still, avoid sharing live tokens elsewhere and prefer test tokens when possible.",
      },
      {
        q: "Can it verify RS256 tokens?",
        a: "Signature verification currently supports HMAC algorithms.",
      },
      {
        q: "What certificate format is supported?",
        a: "PEM encoded X.509 certificates.",
      },
    ],
    keywords: [
      "jwt decoder online",
      "ssl certificate decoder",
      "x509 certificate parser",
      "check certificate expiry",
    ],
  },
  {
    id: "postmortem",
    slug: "incident-postmortem-builder",
    name: "Postmortem Builder",
    metaTitle: "Incident Postmortem Template & Builder (Markdown, 5 Whys)",
    description:
      "Build blameless incident postmortems with a timeline, impact, 5 Whys and action items. Live preview, Markdown export and a Slack update in one click.",
    h1: "SRE Incident Postmortem Builder",
    intro:
      "Write clear, blameless postmortems faster. Fill in the sections, preview the report and export Markdown or a Slack summary.",
    features: [
      "Impact, root cause, timeline and action item sections",
      "Editable 5 Whys",
      "Live rendered preview and Markdown export",
      "Copy a ready-made Slack update; drafts auto-save locally",
    ],
    faqs: [
      {
        q: "What is a blameless postmortem?",
        a: "A review that focuses on systems and process rather than individuals, so teams learn without fear.",
      },
      {
        q: "Is my draft saved?",
        a: "It auto-saves in your browser's local storage only.",
      },
      {
        q: "Can I paste it into Confluence or GitHub?",
        a: "Yes. Export the Markdown and paste it anywhere that supports Markdown.",
      },
    ],
    keywords: [
      "incident postmortem template",
      "blameless postmortem",
      "5 whys template",
      "sre postmortem generator",
    ],
  },
  {
    id: "iamrbac",
    slug: "iam-policy-analyzer",
    name: "IAM & RBAC Analyzer",
    metaTitle: "IAM Policy & Kubernetes RBAC Least-Privilege Analyzer",
    description:
      "Paste AWS IAM policies or Kubernetes RBAC YAML to find wildcards, admin access and privilege escalation risks, with least-privilege suggestions. Private and free.",
    h1: "IAM & RBAC Least-Privilege Analyzer",
    intro:
      "Find over-permissive policies fast. The analyzer flags wildcard actions, broad resources and risky role bindings and explains how to tighten them.",
    features: [
      "AWS IAM JSON policy analysis",
      "Kubernetes Role, ClusterRole and binding checks",
      "Severity filter and JSON/YAML formatting",
      "Concrete least-privilege recommendations",
    ],
    faqs: [
      {
        q: "What does it flag in IAM policies?",
        a: "Wildcard actions and resources, admin-style access and actions that commonly lead to privilege escalation.",
      },
      {
        q: "Does it support Kubernetes RBAC?",
        a: "Yes, including cluster-admin bindings and wildcard verbs or resources.",
      },
      {
        q: "Is the policy uploaded?",
        a: "No, the analysis runs locally in your browser.",
      },
    ],
    keywords: [
      "iam policy analyzer",
      "least privilege checker",
      "kubernetes rbac analyzer",
      "aws iam policy validator",
    ],
  },
  {
    id: "slo",
    slug: "slo-error-budget-calculator",
    name: "SLO Calculator",
    metaTitle: "SLO & Error Budget Calculator — Uptime to Downtime",
    description:
      "Convert SLO targets like 99.9% into allowed downtime per day, month and year, calculate error budgets and burn rates. Free SRE calculator.",
    h1: "SLO & Error Budget Calculator",
    intro:
      "See what your availability target really allows. Calculate downtime budgets, allowed errors per month and burn rate alerts.",
    features: [
      "Downtime per day, week, month and year",
      "Allowed errors from monthly request volume",
      "Burn rate guidance",
      "Compare common targets from 99% to 99.999%",
    ],
    faqs: [
      {
        q: "How much downtime is 99.9% per month?",
        a: "About 43 minutes in a 30-day month.",
      },
      {
        q: "What is an error budget?",
        a: "The amount of unreliability your SLO allows, which teams spend on releases and risk.",
      },
      {
        q: "What is burn rate?",
        a: "How fast you consume the error budget compared to the rate that would exactly use it up over the SLO window.",
      },
    ],
    keywords: [
      "slo calculator",
      "error budget calculator",
      "uptime downtime calculator",
      "99.9 availability downtime",
    ],
  },
  {
    id: "configgen",
    slug: "nginx-systemd-config-generator",
    name: "Nginx & systemd Generator",
    metaTitle: "Nginx Reverse Proxy & systemd Unit File Generator",
    description:
      "Generate Nginx reverse proxy configs and systemd service files with sensible, secure defaults: TLS, gzip, body size, restart policy and environment files.",
    h1: "Nginx & systemd Unit Generator",
    intro:
      "Fill in a few fields and get production-ready configuration with copy-paste output for Nginx and systemd.",
    features: [
      "Nginx reverse proxy with TLS, gzip and upload size options",
      "systemd service unit with restart policy and EnvironmentFile",
      "Secure defaults and comments",
      "One-click copy",
    ],
    faqs: [
      {
        q: "Where do I put the generated Nginx config?",
        a: "Usually in /etc/nginx/conf.d/ or sites-available, then test with nginx -t and reload.",
      },
      {
        q: "Where do systemd units go?",
        a: "Save them in /etc/systemd/system/, then run systemctl daemon-reload and enable the service.",
      },
      {
        q: "Is the output production ready?",
        a: "It follows common best practices; review it for your environment before deploying.",
      },
    ],
    keywords: [
      "nginx reverse proxy config generator",
      "systemd service file generator",
      "systemd unit generator",
      "nginx config builder",
    ],
  },
  {
    id: "regexlog",
    slug: "regex-and-log-tester",
    name: "Log & Regex Tester",
    metaTitle: "Regex Tester for Logs — Highlight Matches & Copy grep -E",
    description:
      "Test regular expressions against real log lines with highlighted matches, capture groups and a ready-to-copy grep -E command. Runs locally in your browser.",
    h1: "DevOps Log & Regex Tester",
    intro:
      "Paste logs, write a pattern and see matches highlighted instantly. Copy the equivalent grep command for your terminal.",
    features: [
      "Inline highlighted matches in logs",
      "Capture groups and flags",
      "Copy grep -E command",
      "Samples for nginx, syslog and JSON logs",
    ],
    faqs: [
      {
        q: "Which regex flavor is used?",
        a: "JavaScript regular expressions. Most simple patterns work the same in grep -E.",
      },
      {
        q: "Are my logs uploaded?",
        a: "No, matching happens in your browser.",
      },
      {
        q: "Can I test multi-line logs?",
        a: "Yes, paste multiple lines and use the multiline flag if needed.",
      },
    ],
    keywords: [
      "regex tester logs",
      "grep regex tester",
      "log pattern tester",
      "regex for nginx logs",
    ],
  },
  {
    id: "infradiagram",
    slug: "cloud-architecture-diagram-maker",
    name: "Cloud Diagram Builder",
    metaTitle: "Free Cloud Architecture Diagram Maker — AWS, Azure, GCP (draw.io alternative)",
    description:
      "Draw cloud architecture diagrams with AWS, Azure and GCP icons, zones, shapes and arrows. Templates, undo/redo, and export to PNG, SVG, draw.io or Mermaid.",
    h1: "Cloud Infrastructure Diagram Builder",
    intro:
      "A simple draw.io-style canvas for cloud architecture. Drag in services, group them into VPCs and subnets, connect them with arrows and export.",
    features: [
      "150+ AWS, Azure, GCP and Kubernetes service icons, plus your own SVG/PNG icons",
      "Zones, shapes, text, resizing, layers, align and multi-select",
      "Ready-made architecture templates",
      "Export to PNG, SVG, draw.io, JSON and Mermaid",
    ],
    faqs: [
      {
        q: "Can I open my diagram in draw.io?",
        a: "Yes. Export as .drawio and open it in diagrams.net.",
      },
      {
        q: "Are the icons official?",
        a: "Built-in icons are simple category-based symbols. Use the My Icon button to add official vendor icons you download yourself.",
      },
      {
        q: "Is it free and private?",
        a: "Yes. Diagrams are stored only in your browser.",
      },
    ],
    keywords: [
      "cloud architecture diagram tool",
      "aws architecture diagram maker",
      "azure diagram tool free",
      "draw.io alternative cloud",
    ],
  },
];

export const TOOL_SEO_BY_SLUG: Record<string, ToolSeo> = Object.fromEntries(
  TOOL_SEO.map((t) => [t.slug, t])
);

export const TOOL_SEO_BY_ID: Record<string, ToolSeo> = Object.fromEntries(
  TOOL_SEO.map((t) => [t.id, t])
);
