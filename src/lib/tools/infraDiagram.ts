export type CloudVendor = "aws" | "azure" | "gcp" | "common";

export interface InfraPaletteItem {
  id: string;
  label: string;
  vendor: CloudVendor;
  subtitle: string;
}

export interface InfraNodeItem {
  id: string;
  label: string;
  subtitle: string;
  vendor: CloudVendor;
  x: number;
  y: number;
}

export interface InfraEdgeItem {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export const INFRA_PALETTE: InfraPaletteItem[] = [
  // AWS
  { id: "aws-cloudfront", label: "CloudFront", vendor: "aws", subtitle: "CDN / Edge" },
  { id: "aws-alb", label: "ALB", vendor: "aws", subtitle: "Load Balancer" },
  { id: "aws-eks", label: "Amazon EKS", vendor: "aws", subtitle: "Kubernetes" },
  { id: "aws-ec2", label: "Amazon EC2", vendor: "aws", subtitle: "Compute" },
  { id: "aws-lambda", label: "AWS Lambda", vendor: "aws", subtitle: "Serverless" },
  { id: "aws-rds", label: "Amazon RDS", vendor: "aws", subtitle: "PostgreSQL" },
  { id: "aws-s3", label: "Amazon S3", vendor: "aws", subtitle: "Object Store" },
  { id: "aws-sqs", label: "Amazon SQS", vendor: "aws", subtitle: "Queue" },

  // Azure
  { id: "az-frontdoor", label: "Front Door", vendor: "azure", subtitle: "Global Edge" },
  { id: "az-appgw", label: "App Gateway", vendor: "azure", subtitle: "WAF / L7 LB" },
  { id: "az-aks", label: "Azure AKS", vendor: "azure", subtitle: "Kubernetes" },
  { id: "az-appservice", label: "App Service", vendor: "azure", subtitle: "Web App" },
  { id: "az-functions", label: "Azure Functions", vendor: "azure", subtitle: "Serverless" },
  { id: "az-sql", label: "Azure SQL", vendor: "azure", subtitle: "Managed DB" },
  { id: "az-blob", label: "Blob Storage", vendor: "azure", subtitle: "Object Store" },
  { id: "az-kv", label: "Key Vault", vendor: "azure", subtitle: "Secrets" },

  // GCP
  { id: "gcp-lb", label: "Cloud LB", vendor: "gcp", subtitle: "Global HTTP(S)" },
  { id: "gcp-gke", label: "Google GKE", vendor: "gcp", subtitle: "Kubernetes" },
  { id: "gcp-run", label: "Cloud Run", vendor: "gcp", subtitle: "Containers" },
  { id: "gcp-sql", label: "Cloud SQL", vendor: "gcp", subtitle: "Managed DB" },
  { id: "gcp-gcs", label: "Cloud Storage", vendor: "gcp", subtitle: "Bucket" },
  { id: "gcp-pubsub", label: "Pub/Sub", vendor: "gcp", subtitle: "Messaging" },

  // Common / K8s
  { id: "common-users", label: "Users / Client", vendor: "common", subtitle: "HTTPS" },
  { id: "common-waf", label: "Firewall / WAF", vendor: "common", subtitle: "Security" },
  { id: "common-redis", label: "Redis Cache", vendor: "common", subtitle: "In-Memory" },
  { id: "common-kafka", label: "Kafka", vendor: "common", subtitle: "Event Stream" },
  { id: "common-prom", label: "Prometheus", vendor: "common", subtitle: "Monitoring" },
];

export const INFRA_TEMPLATES: Record<
  string,
  { nodes: InfraNodeItem[]; edges: InfraEdgeItem[] }
> = {
  "AWS 3-Tier Web": {
    nodes: [
      { id: "n1", label: "Users / Client", subtitle: "HTTPS", vendor: "common", x: 20, y: 120 },
      { id: "n2", label: "CloudFront", subtitle: "CDN / WAF", vendor: "aws", x: 220, y: 120 },
      { id: "n3", label: "ALB", subtitle: "Public Subnet", vendor: "aws", x: 420, y: 120 },
      { id: "n4", label: "Amazon EKS", subtitle: "Private Subnet", vendor: "aws", x: 620, y: 50 },
      { id: "n5", label: "Amazon S3", subtitle: "Static Assets", vendor: "aws", x: 620, y: 200 },
      { id: "n6", label: "Amazon RDS", subtitle: "Multi-AZ DB", vendor: "aws", x: 830, y: 50 },
    ],
    edges: [
      { id: "e1-2", source: "n1", target: "n2", label: "HTTPS" },
      { id: "e2-3", source: "n2", target: "n3" },
      { id: "e3-4", source: "n3", target: "n4" },
      { id: "e2-5", source: "n2", target: "n5" },
      { id: "e4-6", source: "n4", target: "n6", label: "TCP 5432" },
    ],
  },
  "Azure AKS Microservices": {
    nodes: [
      { id: "a1", label: "Users / Client", subtitle: "HTTPS", vendor: "common", x: 20, y: 120 },
      { id: "a2", label: "Front Door", subtitle: "Global Edge", vendor: "azure", x: 220, y: 120 },
      { id: "a3", label: "App Gateway", subtitle: "WAF v2", vendor: "azure", x: 420, y: 120 },
      { id: "a4", label: "Azure AKS", subtitle: "Private VNet", vendor: "azure", x: 620, y: 120 },
      { id: "a5", label: "Key Vault", subtitle: "CSI Secrets", vendor: "azure", x: 620, y: 250 },
      { id: "a6", label: "Azure SQL", subtitle: "Private Link", vendor: "azure", x: 830, y: 120 },
    ],
    edges: [
      { id: "ae1", source: "a1", target: "a2" },
      { id: "ae2", source: "a2", target: "a3" },
      { id: "ae3", source: "a3", target: "a4" },
      { id: "ae4", source: "a4", target: "a5" },
      { id: "ae5", source: "a4", target: "a6" },
    ],
  },
  "GCP Serverless": {
    nodes: [
      { id: "g1", label: "Users / Client", subtitle: "HTTPS", vendor: "common", x: 20, y: 120 },
      { id: "g2", label: "Cloud LB", subtitle: "Anycast IP", vendor: "gcp", x: 220, y: 120 },
      { id: "g3", label: "Cloud Run", subtitle: "API Service", vendor: "gcp", x: 430, y: 120 },
      { id: "g4", label: "Pub/Sub", subtitle: "Async Events", vendor: "gcp", x: 640, y: 40 },
      { id: "g5", label: "Cloud SQL", subtitle: "PostgreSQL", vendor: "gcp", x: 640, y: 200 },
    ],
    edges: [
      { id: "ge1", source: "g1", target: "g2" },
      { id: "ge2", source: "g2", target: "g3" },
      { id: "ge3", source: "g3", target: "g4" },
      { id: "ge4", source: "g3", target: "g5" },
    ],
  },
};

export function exportInfraToMermaid(
  nodes: InfraNodeItem[],
  edges: InfraEdgeItem[]
): string {
  const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_]/g, "_");
  const nodeLines = nodes.map((n) => {
    const vendorTag = n.vendor === "common" ? "" : `${n.vendor.toUpperCase()}: `;
    const text = `${vendorTag}${n.label}${n.subtitle ? ` (${n.subtitle})` : ""}`.replace(
      /"/g,
      "'"
    );
    return `  ${safeId(n.id)}["${text}"]`;
  });

  const edgeLines = edges.map((e) =>
    e.label
      ? `  ${safeId(e.source)} -->|${e.label}| ${safeId(e.target)}`
      : `  ${safeId(e.source)} --> ${safeId(e.target)}`
  );

  return `flowchart LR\n${nodeLines.join("\n")}\n${edgeLines.join("\n")}`;
}
