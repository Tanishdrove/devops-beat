export type CloudVendor = "aws" | "azure" | "gcp" | "common";

export type InfraCategory =
  | "compute"
  | "container"
  | "serverless"
  | "database"
  | "storage"
  | "network"
  | "lb"
  | "edge"
  | "dns"
  | "security"
  | "identity"
  | "secret"
  | "messaging"
  | "queue"
  | "analytics"
  | "ai"
  | "monitoring"
  | "devtools"
  | "api"
  | "cache"
  | "vpn"
  | "firewall"
  | "iot"
  | "backup"
  | "mgmt"
  | "client"
  | "layout";

export const INFRA_CATEGORY_GROUP: Record<InfraCategory, string> = {
  compute: "Compute",
  container: "Compute",
  serverless: "Compute",
  network: "Network",
  lb: "Network",
  edge: "Network",
  dns: "Network",
  vpn: "Network",
  firewall: "Network",
  api: "Network",
  database: "Data",
  storage: "Data",
  cache: "Data",
  backup: "Data",
  analytics: "Data",
  security: "Security",
  identity: "Security",
  secret: "Security",
  messaging: "Integration",
  queue: "Integration",
  ai: "AI / ML",
  monitoring: "DevOps & Ops",
  devtools: "DevOps & Ops",
  mgmt: "DevOps & Ops",
  iot: "Other",
  client: "Other",
  layout: "Other",
};

export const INFRA_CATEGORY_GROUPS = [
  "Compute",
  "Network",
  "Data",
  "Security",
  "Integration",
  "AI / ML",
  "DevOps & Ops",
  "Other",
];

export interface InfraPaletteItem {
  id: string;
  label: string;
  vendor: CloudVendor;
  subtitle: string;
  category?: InfraCategory;
}

export type InfraNodeKind =
  | "service"
  | "group"
  | "text"
  | "box"
  | "pill"
  | "diamond"
  | "cylinder"
  | "hexagon"
  | "cloud"
  | "image";

export interface InfraNodeItem {
  id: string;
  label: string;
  subtitle: string;
  vendor: CloudVendor;
  nodeKind?: InfraNodeKind;
  width?: number;
  height?: number;
  color?: string;
  zIndex?: number;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  textColor?: string;
  align?: "left" | "center" | "right";
  iconSize?: number;
  labelBelow?: boolean;
  imageSrc?: string;
  fill?: string;
  borderStyle?: "solid" | "dashed" | "dotted";
  borderWidth?: number;
  iconId?: string;
  x: number;
  y: number;
}

export interface InfraEdgeItem {
  id: string;
  source: string;
  target: string;
  label?: string;
  dashed?: boolean;
  color?: string;
  fontSize?: number;
  thickness?: number;
  startArrow?: boolean;
  endArrow?: boolean;
  edgeType?: "smoothstep" | "default";
}

const BASE_PALETTE: InfraPaletteItem[] = [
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
  { id: "zone-vpc", label: "VPC / VNet Zone", vendor: "common", subtitle: "10.0.0.0/16" },
  { id: "zone-text", label: "Text Label", vendor: "common", subtitle: "Annotation" },
];

const BASE_CATEGORY: Record<string, InfraCategory> = {
  "aws-cloudfront": "edge",
  "aws-alb": "lb",
  "aws-eks": "container",
  "aws-ec2": "compute",
  "aws-lambda": "serverless",
  "aws-rds": "database",
  "aws-s3": "storage",
  "aws-sqs": "queue",
  "az-frontdoor": "edge",
  "az-appgw": "lb",
  "az-aks": "container",
  "az-appservice": "compute",
  "az-functions": "serverless",
  "az-sql": "database",
  "az-blob": "storage",
  "az-kv": "secret",
  "gcp-lb": "lb",
  "gcp-gke": "container",
  "gcp-run": "container",
  "gcp-sql": "database",
  "gcp-gcs": "storage",
  "gcp-pubsub": "messaging",
  "common-users": "client",
  "common-waf": "firewall",
  "common-redis": "cache",
  "common-kafka": "messaging",
  "common-prom": "monitoring",
  "zone-vpc": "layout",
  "zone-text": "layout",
};

type PaletteRow = [string, string, CloudVendor, string, InfraCategory];

const EXTRA_ROWS: PaletteRow[] = [
  // AWS
  ["aws-vpc", "VPC", "aws", "Virtual Network", "network"],
  ["aws-igw", "Internet Gateway", "aws", "IGW", "network"],
  ["aws-nat", "NAT Gateway", "aws", "Egress", "network"],
  ["aws-tgw", "Transit Gateway", "aws", "Hub Routing", "network"],
  ["aws-route53", "Route 53", "aws", "DNS", "dns"],
  ["aws-nlb", "Network LB", "aws", "L4 Load Balancer", "lb"],
  ["aws-apigw", "API Gateway", "aws", "REST / HTTP API", "api"],
  ["aws-vpn", "Site-to-Site VPN", "aws", "IPsec", "vpn"],
  ["aws-directconnect", "Direct Connect", "aws", "Dedicated Link", "vpn"],
  ["aws-waf", "AWS WAF", "aws", "Web Firewall", "firewall"],
  ["aws-ecs", "Amazon ECS", "aws", "Containers", "container"],
  ["aws-fargate", "AWS Fargate", "aws", "Serverless Containers", "container"],
  ["aws-ecr", "Amazon ECR", "aws", "Image Registry", "container"],
  ["aws-beanstalk", "Elastic Beanstalk", "aws", "PaaS", "compute"],
  ["aws-batch", "AWS Batch", "aws", "Batch Jobs", "compute"],
  ["aws-dynamodb", "DynamoDB", "aws", "NoSQL", "database"],
  ["aws-aurora", "Aurora", "aws", "Cloud-native DB", "database"],
  ["aws-elasticache", "ElastiCache", "aws", "Redis / Memcached", "cache"],
  ["aws-opensearch", "OpenSearch", "aws", "Search & Logs", "analytics"],
  ["aws-efs", "Amazon EFS", "aws", "Shared File System", "storage"],
  ["aws-ebs", "Amazon EBS", "aws", "Block Volume", "storage"],
  ["aws-backup", "AWS Backup", "aws", "Backups", "backup"],
  ["aws-sns", "Amazon SNS", "aws", "Pub/Sub Topics", "messaging"],
  ["aws-eventbridge", "EventBridge", "aws", "Event Bus", "messaging"],
  ["aws-kinesis", "Kinesis", "aws", "Streaming", "messaging"],
  ["aws-ses", "Amazon SES", "aws", "Email", "messaging"],
  ["aws-stepfn", "Step Functions", "aws", "Workflows", "serverless"],
  ["aws-glue", "AWS Glue", "aws", "ETL", "analytics"],
  ["aws-athena", "Amazon Athena", "aws", "SQL on S3", "analytics"],
  ["aws-redshift", "Redshift", "aws", "Data Warehouse", "analytics"],
  ["aws-sagemaker", "SageMaker", "aws", "ML Platform", "ai"],
  ["aws-iam", "AWS IAM", "aws", "Roles & Policies", "identity"],
  ["aws-cognito", "Cognito", "aws", "User Auth", "identity"],
  ["aws-secrets", "Secrets Manager", "aws", "Secrets", "secret"],
  ["aws-kms", "AWS KMS", "aws", "Encryption Keys", "secret"],
  ["aws-guardduty", "GuardDuty", "aws", "Threat Detection", "security"],
  ["aws-cloudwatch", "CloudWatch", "aws", "Metrics & Logs", "monitoring"],
  ["aws-cloudtrail", "CloudTrail", "aws", "Audit Log", "mgmt"],
  ["aws-codepipeline", "CodePipeline", "aws", "CI/CD", "devtools"],
  ["aws-codebuild", "CodeBuild", "aws", "Build", "devtools"],
  // Azure
  ["az-vnet", "Virtual Network", "azure", "VNet", "network"],
  ["az-vm", "Virtual Machine", "azure", "Compute", "compute"],
  ["az-vmss", "VM Scale Set", "azure", "Autoscaling VMs", "compute"],
  ["az-aci", "Container Instances", "azure", "Serverless Containers", "container"],
  ["az-acr", "Container Registry", "azure", "ACR", "container"],
  ["az-containerapps", "Container Apps", "azure", "Microservices", "container"],
  ["az-lb", "Load Balancer", "azure", "L4", "lb"],
  ["az-traffic", "Traffic Manager", "azure", "DNS Routing", "dns"],
  ["az-dns", "Azure DNS", "azure", "DNS Zones", "dns"],
  ["az-cdn", "Azure CDN", "azure", "Content Delivery", "edge"],
  ["az-apim", "API Management", "azure", "API Gateway", "api"],
  ["az-nsg", "NSG", "azure", "Network Security Group", "firewall"],
  ["az-firewall", "Azure Firewall", "azure", "Managed Firewall", "firewall"],
  ["az-bastion", "Bastion", "azure", "Secure RDP/SSH", "security"],
  ["az-vpngw", "VPN Gateway", "azure", "Site-to-Site", "vpn"],
  ["az-expressroute", "ExpressRoute", "azure", "Private Link-up", "vpn"],
  ["az-privatelink", "Private Link", "azure", "Private Endpoint", "network"],
  ["az-cosmos", "Cosmos DB", "azure", "Multi-model NoSQL", "database"],
  ["az-postgres", "Azure PostgreSQL", "azure", "Flexible Server", "database"],
  ["az-redis", "Azure Cache", "azure", "Redis", "cache"],
  ["az-files", "Azure Files", "azure", "SMB / NFS", "storage"],
  ["az-servicebus", "Service Bus", "azure", "Queues & Topics", "queue"],
  ["az-eventhub", "Event Hubs", "azure", "Streaming", "messaging"],
  ["az-eventgrid", "Event Grid", "azure", "Event Routing", "messaging"],
  ["az-logicapps", "Logic Apps", "azure", "Workflows", "serverless"],
  ["az-adf", "Data Factory", "azure", "ETL", "analytics"],
  ["az-synapse", "Synapse", "azure", "Analytics", "analytics"],
  ["az-databricks", "Databricks", "azure", "Spark", "analytics"],
  ["az-openai", "Azure OpenAI", "azure", "LLM Service", "ai"],
  ["az-entra", "Entra ID", "azure", "Identity", "identity"],
  ["az-defender", "Defender for Cloud", "azure", "Security Posture", "security"],
  ["az-monitor", "Azure Monitor", "azure", "Metrics & Alerts", "monitoring"],
  ["az-loganalytics", "Log Analytics", "azure", "Logs", "monitoring"],
  ["az-appinsights", "App Insights", "azure", "APM", "monitoring"],
  ["az-devops", "Azure DevOps", "azure", "Pipelines", "devtools"],
  ["az-backup", "Azure Backup", "azure", "Recovery Vault", "backup"],
  // GCP
  ["gcp-vpc", "VPC Network", "gcp", "Global VPC", "network"],
  ["gcp-nat", "Cloud NAT", "gcp", "Egress", "network"],
  ["gcp-dns", "Cloud DNS", "gcp", "DNS", "dns"],
  ["gcp-cdn", "Cloud CDN", "gcp", "Edge Cache", "edge"],
  ["gcp-armor", "Cloud Armor", "gcp", "WAF / DDoS", "firewall"],
  ["gcp-apigee", "Apigee", "gcp", "API Management", "api"],
  ["gcp-vpn", "Cloud VPN", "gcp", "IPsec", "vpn"],
  ["gcp-interconnect", "Interconnect", "gcp", "Dedicated Link", "vpn"],
  ["gcp-gce", "Compute Engine", "gcp", "VMs", "compute"],
  ["gcp-gae", "App Engine", "gcp", "PaaS", "compute"],
  ["gcp-functions", "Cloud Functions", "gcp", "Serverless", "serverless"],
  ["gcp-ar", "Artifact Registry", "gcp", "Images & Packages", "container"],
  ["gcp-spanner", "Cloud Spanner", "gcp", "Global SQL", "database"],
  ["gcp-bigtable", "Bigtable", "gcp", "Wide-column", "database"],
  ["gcp-firestore", "Firestore", "gcp", "Document DB", "database"],
  ["gcp-memorystore", "Memorystore", "gcp", "Redis", "cache"],
  ["gcp-filestore", "Filestore", "gcp", "NFS", "storage"],
  ["gcp-bq", "BigQuery", "gcp", "Data Warehouse", "analytics"],
  ["gcp-dataflow", "Dataflow", "gcp", "Stream / Batch", "analytics"],
  ["gcp-dataproc", "Dataproc", "gcp", "Spark / Hadoop", "analytics"],
  ["gcp-composer", "Cloud Composer", "gcp", "Airflow", "analytics"],
  ["gcp-vertex", "Vertex AI", "gcp", "ML Platform", "ai"],
  ["gcp-iam", "Cloud IAM", "gcp", "Roles & Policies", "identity"],
  ["gcp-kms", "Cloud KMS", "gcp", "Encryption Keys", "secret"],
  ["gcp-secret", "Secret Manager", "gcp", "Secrets", "secret"],
  ["gcp-logging", "Cloud Logging", "gcp", "Logs", "monitoring"],
  ["gcp-monitoring", "Cloud Monitoring", "gcp", "Metrics & Alerts", "monitoring"],
  ["gcp-build", "Cloud Build", "gcp", "CI/CD", "devtools"],
  // Common / K8s / On-prem / Tools
  ["common-browser", "Web Browser", "common", "Client", "client"],
  ["common-mobile", "Mobile App", "common", "iOS / Android", "client"],
  ["common-onprem", "On-Prem Server", "common", "Datacenter", "compute"],
  ["common-vm", "Virtual Machine", "common", "Generic VM", "compute"],
  ["common-router", "Router", "common", "Network Device", "network"],
  ["common-switch", "Switch", "common", "Network Device", "network"],
  ["common-lb", "Load Balancer", "common", "HAProxy / Nginx", "lb"],
  ["common-vpn", "VPN Gateway", "common", "WireGuard / IPsec", "vpn"],
  ["common-dns", "DNS", "common", "CoreDNS / BIND", "dns"],
  ["common-cdn", "CDN", "common", "Cloudflare / Akamai", "edge"],
  ["common-pod", "Kubernetes Pod", "common", "Workload", "container"],
  ["common-ingress", "Ingress Controller", "common", "Nginx / Traefik", "lb"],
  ["common-mesh", "Service Mesh", "common", "Istio / Linkerd", "network"],
  ["common-docker", "Docker", "common", "Container Runtime", "container"],
  ["common-github", "GitHub / Git", "common", "Source Control", "devtools"],
  ["common-jenkins", "Jenkins", "common", "CI Server", "devtools"],
  ["common-argocd", "ArgoCD", "common", "GitOps", "devtools"],
  ["common-terraform", "Terraform", "common", "IaC", "devtools"],
  ["common-vault", "HashiCorp Vault", "common", "Secrets", "secret"],
  ["common-grafana", "Grafana", "common", "Dashboards", "monitoring"],
  ["common-elk", "Elasticsearch", "common", "Search & Logs", "analytics"],
  ["common-postgres", "PostgreSQL", "common", "Relational DB", "database"],
  ["common-mongo", "MongoDB", "common", "Document DB", "database"],
  ["common-rabbit", "RabbitMQ", "common", "Message Broker", "queue"],
  ["common-nfs", "NFS / NAS", "common", "File Storage", "storage"],
  ["common-iot", "IoT Device", "common", "Sensors", "iot"],
];

export const INFRA_PALETTE: InfraPaletteItem[] = [
  ...BASE_PALETTE.map((p) => ({ ...p, category: BASE_CATEGORY[p.id] })),
  ...EXTRA_ROWS.map(([id, label, vendor, subtitle, category]) => ({
    id,
    label,
    vendor,
    subtitle,
    category,
  })),
];

export const INFRA_TEMPLATES: Record<
  string,
  { nodes: InfraNodeItem[]; edges: InfraEdgeItem[] }
> = {
  "Enterprise VPC (Draw.io)": {
    nodes: [
      { id: "z_edge", label: "1. Edge & Perimeter", subtitle: "Global", vendor: "aws", nodeKind: "group", width: 205, height: 390, color: "#94a3b8", x: 10, y: 10 },
      { id: "z_vpc", label: "VPC: 172.71.0.0/16", subtitle: "Primary Region", vendor: "aws", nodeKind: "group", width: 690, height: 390, color: "#a855f7", x: 235, y: 10 },
      { id: "z_pub", label: "2. Public Subnet", subtitle: "Ingress / NAT", vendor: "aws", nodeKind: "group", width: 205, height: 335, color: "#84cc16", x: 250, y: 50 },
      { id: "z_priv", label: "3. Private Subnet", subtitle: "App & Services", vendor: "aws", nodeKind: "group", width: 225, height: 335, color: "#06b6d4", x: 470, y: 50 },
      { id: "z_db", label: "4. Database Subnet", subtitle: "Isolated Data", vendor: "aws", nodeKind: "group", width: 195, height: 335, color: "#ec4899", x: 710, y: 50 },
      { id: "e1", label: "Users / Client", subtitle: "Browsers", vendor: "common", x: 25, y: 55 },
      { id: "e2", label: "CloudFront", subtitle: "CDN + WAF", vendor: "aws", x: 25, y: 165 },
      { id: "e3", label: "Amazon S3", subtitle: "Static Assets", vendor: "aws", x: 25, y: 280 },
      { id: "p1", label: "ALB", subtitle: "External LB", vendor: "aws", x: 265, y: 95 },
      { id: "p2", label: "NAT Gateway", subtitle: "Egress", vendor: "aws", x: 265, y: 235 },
      { id: "a1", label: "Amazon EKS", subtitle: "API & Web Pods", vendor: "aws", x: 495, y: 95 },
      { id: "a2", label: "Redis Cache", subtitle: "Sessions", vendor: "common", x: 495, y: 235 },
      { id: "d1", label: "Amazon RDS", subtitle: "Primary DB", vendor: "aws", x: 722, y: 95 },
      { id: "d2", label: "Amazon S3", subtitle: "DB Backups", vendor: "aws", x: 722, y: 235 },
      { id: "t1", label: "All DB traffic stays inside isolated subnet", subtitle: "", vendor: "common", nodeKind: "text", x: 470, y: 412 },
    ],
    edges: [
      { id: "ee1", source: "e1", target: "e2", label: "HTTPS", color: "#f59e0b" },
      { id: "ee2", source: "e2", target: "e3", dashed: true, color: "#10b981" },
      { id: "ee3", source: "e2", target: "p1", label: "TLS", color: "#f59e0b" },
      { id: "ee4", source: "p1", target: "a1", color: "#38bdf8" },
      { id: "ee5", source: "a1", target: "p2", dashed: true, color: "#38bdf8" },
      { id: "ee6", source: "a1", target: "a2", color: "#a855f7" },
      { id: "ee7", source: "a1", target: "d1", label: "TCP 5432", color: "#ec4899" },
      { id: "ee8", source: "d1", target: "d2", dashed: true, color: "#ec4899" },
    ],
  },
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
  "AWS Serverless Event-Driven": {
    nodes: [
      { id: "as_z_edge", label: "1. Edge & Auth", subtitle: "Global", vendor: "aws", nodeKind: "group", width: 195, height: 320, color: "#f59e0b", x: 10, y: 10 },
      { id: "as_z_comp", label: "2. Serverless Compute", subtitle: "Event-Driven", vendor: "aws", nodeKind: "group", width: 410, height: 320, color: "#38bdf8", x: 225, y: 10 },
      { id: "as_z_data", label: "3. Persistence & Lake", subtitle: "Multi-AZ", vendor: "aws", nodeKind: "group", width: 205, height: 320, color: "#10b981", x: 655, y: 10 },
      { id: "as_u", label: "Users / Client", subtitle: "HTTPS / JWT", vendor: "common", x: 28, y: 60 },
      { id: "as_cf", label: "CloudFront", subtitle: "CDN + WAF", vendor: "aws", x: 28, y: 185 },
      { id: "as_alb", label: "ALB", subtitle: "API Gateway", vendor: "aws", x: 245, y: 60 },
      { id: "as_l1", label: "AWS Lambda", subtitle: "Orders API", vendor: "aws", x: 445, y: 60 },
      { id: "as_sqs", label: "Amazon SQS", subtitle: "Order Events", vendor: "aws", x: 245, y: 185 },
      { id: "as_l2", label: "AWS Lambda", subtitle: "Worker / Billing", vendor: "aws", x: 445, y: 185 },
      { id: "as_rds", label: "Amazon RDS", subtitle: "Aurora Postgres", vendor: "aws", x: 675, y: 60 },
      { id: "as_s3", label: "Amazon S3", subtitle: "Invoices / Logs", vendor: "aws", x: 675, y: 185 },
      { id: "as_txt", label: "Async SQS decouples API latency from billing", subtitle: "", vendor: "common", nodeKind: "text", x: 235, y: 342 },
    ],
    edges: [
      { id: "ase1", source: "as_u", target: "as_cf", label: "HTTPS", color: "#f59e0b" },
      { id: "ase2", source: "as_cf", target: "as_alb", label: "TLS", color: "#f59e0b" },
      { id: "ase3", source: "as_alb", target: "as_l1", label: "Invoke", color: "#38bdf8" },
      { id: "ase4", source: "as_l1", target: "as_sqs", label: "Enqueue", dashed: true, color: "#a855f7" },
      { id: "ase5", source: "as_sqs", target: "as_l2", label: "Trigger", color: "#a855f7" },
      { id: "ase6", source: "as_l1", target: "as_rds", label: "SQL", color: "#10b981" },
      { id: "ase7", source: "as_l2", target: "as_s3", label: "PutObject", dashed: true, color: "#10b981" },
    ],
  },
  "Azure Hub-Spoke AKS": {
    nodes: [
      { id: "az_z_edge", label: "Global Edge", subtitle: "Anycast", vendor: "azure", nodeKind: "group", width: 195, height: 340, color: "#38bdf8", x: 10, y: 10 },
      { id: "az_z_hub", label: "Hub VNet: 10.0.0.0/16", subtitle: "Ingress & Security", vendor: "azure", nodeKind: "group", width: 205, height: 340, color: "#a855f7", x: 225, y: 10 },
      { id: "az_z_spoke", label: "Spoke VNet: 10.1.0.0/16", subtitle: "Workloads", vendor: "azure", nodeKind: "group", width: 220, height: 340, color: "#06b6d4", x: 450, y: 10 },
      { id: "az_z_data", label: "Private Link Data", subtitle: "No Public IP", vendor: "azure", nodeKind: "group", width: 205, height: 340, color: "#10b981", x: 690, y: 10 },
      { id: "az_u", label: "Users / Client", subtitle: "HTTPS", vendor: "common", x: 28, y: 65 },
      { id: "az_fd", label: "Front Door", subtitle: "Global Edge", vendor: "azure", x: 28, y: 195 },
      { id: "az_waf", label: "Firewall / WAF", subtitle: "Azure Firewall", vendor: "common", x: 245, y: 65 },
      { id: "az_agw", label: "App Gateway", subtitle: "WAF v2 L7 LB", vendor: "azure", x: 245, y: 195 },
      { id: "az_aks", label: "Azure AKS", subtitle: "Private Cluster", vendor: "azure", x: 475, y: 65 },
      { id: "az_kv", label: "Key Vault", subtitle: "CSI Secrets", vendor: "azure", x: 475, y: 195 },
      { id: "az_sql", label: "Azure SQL", subtitle: "Private Endpoint", vendor: "azure", x: 710, y: 65 },
      { id: "az_blob", label: "Blob Storage", subtitle: "Private Endpoint", vendor: "azure", x: 710, y: 195 },
      { id: "az_txt", label: "VNet Peering + Private Link isolates AKS & SQL", subtitle: "", vendor: "common", nodeKind: "text", x: 245, y: 362 },
    ],
    edges: [
      { id: "aze1", source: "az_u", target: "az_fd", label: "HTTPS", color: "#38bdf8" },
      { id: "aze2", source: "az_fd", target: "az_agw", label: "TLS", color: "#38bdf8" },
      { id: "aze3", source: "az_agw", target: "az_waf", dashed: true, color: "#a855f7" },
      { id: "aze4", source: "az_agw", target: "az_aks", label: "Ingress", color: "#06b6d4" },
      { id: "aze5", source: "az_aks", target: "az_kv", label: "CSI", dashed: true, color: "#f59e0b" },
      { id: "aze6", source: "az_aks", target: "az_sql", label: "TDS 1433", color: "#10b981" },
      { id: "aze7", source: "az_aks", target: "az_blob", dashed: true, color: "#10b981" },
    ],
  },
  "GCP GKE Production": {
    nodes: [
      { id: "g_z_edge", label: "Global Anycast", subtitle: "Cloud Armor", vendor: "gcp", nodeKind: "group", width: 195, height: 330, color: "#10b981", x: 10, y: 10 },
      { id: "g_z_vpc", label: "GCP VPC: 10.20.0.0/16", subtitle: "GKE + Serverless", vendor: "gcp", nodeKind: "group", width: 410, height: 330, color: "#38bdf8", x: 225, y: 10 },
      { id: "g_z_data", label: "Managed Data", subtitle: "Private IP", vendor: "gcp", nodeKind: "group", width: 205, height: 330, color: "#a855f7", x: 655, y: 10 },
      { id: "g_u", label: "Users / Client", subtitle: "HTTPS", vendor: "common", x: 28, y: 65 },
      { id: "g_lb", label: "Cloud LB", subtitle: "Global HTTP(S)", vendor: "gcp", x: 28, y: 190 },
      { id: "g_gke", label: "Google GKE", subtitle: "Autopilot", vendor: "gcp", x: 245, y: 65 },
      { id: "g_run", label: "Cloud Run", subtitle: "PDF Worker", vendor: "gcp", x: 445, y: 65 },
      { id: "g_ps", label: "Pub/Sub", subtitle: "Event Bus", vendor: "gcp", x: 245, y: 190 },
      { id: "g_prom", label: "Prometheus", subtitle: "Managed Metrics", vendor: "common", x: 445, y: 190 },
      { id: "g_sql", label: "Cloud SQL", subtitle: "HA Postgres", vendor: "gcp", x: 675, y: 65 },
      { id: "g_gcs", label: "Cloud Storage", subtitle: "Artifacts", vendor: "gcp", x: 675, y: 190 },
    ],
    edges: [
      { id: "ge1", source: "g_u", target: "g_lb", label: "HTTPS", color: "#10b981" },
      { id: "ge2", source: "g_lb", target: "g_gke", label: "gRPC", color: "#38bdf8" },
      { id: "ge3", source: "g_gke", target: "g_ps", label: "Publish", dashed: true, color: "#f59e0b" },
      { id: "ge4", source: "g_ps", target: "g_run", label: "Push", color: "#f59e0b" },
      { id: "ge5", source: "g_gke", target: "g_sql", label: "Proxy", color: "#a855f7" },
      { id: "ge6", source: "g_run", target: "g_gcs", dashed: true, color: "#a855f7" },
      { id: "ge7", source: "g_gke", target: "g_prom", dashed: true, color: "#94a3b8" },
    ],
  },
  "Multi-Region Active-Active DR": {
    nodes: [
      { id: "dr_z_glob", label: "Global Routing", subtitle: "Latency DNS", vendor: "common", nodeKind: "group", width: 200, height: 370, color: "#f59e0b", x: 10, y: 10 },
      { id: "dr_z_us", label: "Region A: us-east-1", subtitle: "Primary Active", vendor: "aws", nodeKind: "group", width: 410, height: 175, color: "#38bdf8", x: 230, y: 10 },
      { id: "dr_z_eu", label: "Region B: eu-west-1", subtitle: "Secondary Active", vendor: "aws", nodeKind: "group", width: 410, height: 175, color: "#10b981", x: 230, y: 205 },
      { id: "dr_z_db", label: "Cross-Region Data", subtitle: "Replication", vendor: "aws", nodeKind: "group", width: 210, height: 370, color: "#ec4899", x: 660, y: 10 },
      { id: "dr_u", label: "Users / Client", subtitle: "Global", vendor: "common", x: 28, y: 55 },
      { id: "dr_cf", label: "CloudFront", subtitle: "Geo Failover", vendor: "aws", x: 28, y: 155 },
      { id: "dr_dec", label: "Region Healthy?", subtitle: "Route53 Check", vendor: "common", nodeKind: "diamond", width: 150, height: 95, color: "#f59e0b", x: 35, y: 265 },
      { id: "dr_alb1", label: "ALB", subtitle: "US-East", vendor: "aws", x: 248, y: 65 },
      { id: "dr_eks1", label: "Amazon EKS", subtitle: "US Pods", vendor: "aws", x: 448, y: 65 },
      { id: "dr_alb2", label: "ALB", subtitle: "EU-West", vendor: "aws", x: 248, y: 260 },
      { id: "dr_eks2", label: "Amazon EKS", subtitle: "EU Pods", vendor: "aws", x: 448, y: 260 },
      { id: "dr_db1", label: "Amazon RDS", subtitle: "Primary Writer", vendor: "aws", x: 682, y: 65 },
      { id: "dr_db2", label: "Amazon RDS", subtitle: "Cross-Region Replica", vendor: "aws", x: 682, y: 260 },
    ],
    edges: [
      { id: "dre1", source: "dr_u", target: "dr_cf", label: "HTTPS", color: "#f59e0b" },
      { id: "dre2", source: "dr_cf", target: "dr_dec", color: "#f59e0b" },
      { id: "dre3", source: "dr_dec", target: "dr_alb1", label: "Yes (US)", color: "#38bdf8" },
      { id: "dre4", source: "dr_dec", target: "dr_alb2", label: "Failover (EU)", dashed: true, color: "#10b981" },
      { id: "dre5", source: "dr_alb1", target: "dr_eks1", color: "#38bdf8" },
      { id: "dre6", source: "dr_alb2", target: "dr_eks2", color: "#10b981" },
      { id: "dre7", source: "dr_eks1", target: "dr_db1", label: "R/W", color: "#ec4899" },
      { id: "dre8", source: "dr_eks2", target: "dr_db2", label: "Read", color: "#ec4899" },
      { id: "dre9", source: "dr_db1", target: "dr_db2", label: "Async Repl", dashed: true, color: "#ec4899" },
    ],
  },
  "GitOps CI/CD Delivery": {
    nodes: [
      { id: "ci_z_src", label: "1. Source & PR", subtitle: "GitHub", vendor: "common", nodeKind: "group", width: 225, height: 310, color: "#a855f7", x: 10, y: 10 },
      { id: "ci_z_sec", label: "2. Build & DevSecOps", subtitle: "CI Pipeline", vendor: "common", nodeKind: "group", width: 240, height: 310, color: "#f59e0b", x: 255, y: 10 },
      { id: "ci_z_prod", label: "3. GitOps Production", subtitle: "ArgoCD Sync", vendor: "aws", nodeKind: "group", width: 350, height: 310, color: "#10b981", x: 515, y: 10 },
      { id: "ci_push", label: "git push main", subtitle: "Pull Request", vendor: "common", nodeKind: "pill", width: 175, height: 64, color: "#a855f7", x: 35, y: 65 },
      { id: "ci_gate", label: "Tests & Lint?", subtitle: "PR Gate", vendor: "common", nodeKind: "diamond", width: 155, height: 95, color: "#f59e0b", x: 45, y: 185 },
      { id: "ci_bld", label: "Container Build", subtitle: "Buildx + Trivy", vendor: "common", nodeKind: "box", width: 190, height: 74, color: "#38bdf8", x: 280, y: 65 },
      { id: "ci_kv", label: "Key Vault", subtitle: "Cosign & Secrets", vendor: "azure", x: 280, y: 195 },
      { id: "ci_s3", label: "Amazon S3", subtitle: "OCI Registry", vendor: "aws", x: 535, y: 65 },
      { id: "ci_eks", label: "Amazon EKS", subtitle: "ArgoCD Rollout", vendor: "aws", x: 695, y: 65 },
      { id: "ci_prom", label: "Prometheus", subtitle: "Canary Metrics", vendor: "common", x: 615, y: 195 },
    ],
    edges: [
      { id: "cie1", source: "ci_push", target: "ci_gate", color: "#a855f7" },
      { id: "cie2", source: "ci_gate", target: "ci_bld", label: "Pass", color: "#10b981" },
      { id: "cie3", source: "ci_bld", target: "ci_kv", label: "Sign", dashed: true, color: "#f59e0b" },
      { id: "cie4", source: "ci_bld", target: "ci_s3", label: "Push Image", color: "#38bdf8" },
      { id: "cie5", source: "ci_s3", target: "ci_eks", label: "Deploy", color: "#10b981" },
      { id: "cie6", source: "ci_eks", target: "ci_prom", label: "Scrape", dashed: true, color: "#94a3b8" },
    ],
  },
  "Zero-Trust K8s Mesh": {
    nodes: [
      { id: "zt_z_ing", label: "1. Zero-Trust Edge", subtitle: "mTLS Termination", vendor: "common", nodeKind: "group", width: 205, height: 340, color: "#f59e0b", x: 10, y: 10 },
      { id: "zt_z_mesh", label: "2. Istio Service Mesh", subtitle: "Strict mTLS", vendor: "aws", nodeKind: "group", width: 390, height: 340, color: "#38bdf8", x: 235, y: 10 },
      { id: "zt_z_data", label: "3. Isolated Data", subtitle: "NetworkPolicy", vendor: "common", nodeKind: "group", width: 210, height: 340, color: "#ec4899", x: 645, y: 10 },
      { id: "zt_u", label: "Users / Client", subtitle: "OIDC Token", vendor: "common", x: 30, y: 60 },
      { id: "zt_waf", label: "Firewall / WAF", subtitle: "Rate Limit", vendor: "common", x: 30, y: 195 },
      { id: "zt_auth", label: "JWT Valid?", subtitle: "OPA / Envoy", vendor: "common", nodeKind: "diamond", width: 150, height: 95, color: "#f59e0b", x: 255, y: 120 },
      { id: "zt_eks", label: "Amazon EKS", subtitle: "API Mesh Pods", vendor: "aws", x: 435, y: 60 },
      { id: "zt_red", label: "Redis Cache", subtitle: "Token Store", vendor: "common", x: 435, y: 195 },
      { id: "zt_rds", label: "Amazon RDS", subtitle: "IAM Auth DB", vendor: "aws", x: 668, y: 60 },
      { id: "zt_prom", label: "Prometheus", subtitle: "Audit & Metrics", vendor: "common", x: 668, y: 195 },
    ],
    edges: [
      { id: "zte1", source: "zt_u", target: "zt_waf", label: "HTTPS", color: "#f59e0b" },
      { id: "zte2", source: "zt_waf", target: "zt_auth", label: "mTLS", color: "#38bdf8" },
      { id: "zte3", source: "zt_auth", target: "zt_eks", label: "Allow", color: "#10b981" },
      { id: "zte4", source: "zt_eks", target: "zt_red", label: "TLS", color: "#a855f7" },
      { id: "zte5", source: "zt_eks", target: "zt_rds", label: "IAM mTLS", color: "#ec4899" },
      { id: "zte6", source: "zt_eks", target: "zt_prom", dashed: true, color: "#94a3b8" },
    ],
  },
  "Kafka Event Streaming": {
    nodes: [
      { id: "kf_z_prod", label: "1. Event Producers", subtitle: "Ingest", vendor: "common", nodeKind: "group", width: 205, height: 330, color: "#38bdf8", x: 10, y: 10 },
      { id: "kf_z_core", label: "2. Streaming Backbone", subtitle: "Partitioned Topics", vendor: "common", nodeKind: "group", width: 230, height: 330, color: "#a855f7", x: 235, y: 10 },
      { id: "kf_z_cons", label: "3. Consumers & Lake", subtitle: "Real-Time", vendor: "aws", nodeKind: "group", width: 350, height: 330, color: "#10b981", x: 485, y: 10 },
      { id: "kf_app", label: "App Service", subtitle: "Clickstream API", vendor: "azure", x: 30, y: 65 },
      { id: "kf_lam", label: "AWS Lambda", subtitle: "Webhook Ingest", vendor: "aws", x: 30, y: 195 },
      { id: "kf_bus", label: "Kafka", subtitle: "3-Broker Cluster", vendor: "common", x: 265, y: 65 },
      { id: "kf_red", label: "Redis Cache", subtitle: "Dedup Window", vendor: "common", x: 265, y: 195 },
      { id: "kf_fn", label: "Azure Functions", subtitle: "Stream Processor", vendor: "azure", x: 505, y: 65 },
      { id: "kf_s3", label: "Amazon S3", subtitle: "Parquet Data Lake", vendor: "aws", x: 665, y: 65 },
      { id: "kf_prom", label: "Prometheus", subtitle: "Consumer Lag", vendor: "common", x: 585, y: 195 },
    ],
    edges: [
      { id: "kfe1", source: "kf_app", target: "kf_bus", label: "Produce", color: "#38bdf8" },
      { id: "kfe2", source: "kf_lam", target: "kf_bus", label: "Produce", color: "#f59e0b" },
      { id: "kfe3", source: "kf_bus", target: "kf_red", dashed: true, color: "#a855f7" },
      { id: "kfe4", source: "kf_bus", target: "kf_fn", label: "Consume", color: "#10b981" },
      { id: "kfe5", source: "kf_fn", target: "kf_s3", label: "Sink", color: "#10b981" },
      { id: "kfe6", source: "kf_bus", target: "kf_prom", label: "JMX", dashed: true, color: "#94a3b8" },
    ],
  },
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function exportInfraToDrawioXml(
  nodes: InfraNodeItem[],
  edges: InfraEdgeItem[]
): string {
  const cellIds = new Map<string, string>();
  nodes.forEach((n, idx) => cellIds.set(n.id, `node_${idx + 2}`));

  const nodeCells = nodes.map((n, idx) => {
    const cid = cellIds.get(n.id) || `node_${idx + 2}`;
    const label = n.subtitle ? `${n.label}\n(${n.subtitle})` : n.label;
    const x = Math.round(n.x);
    const y = Math.round(n.y);

    let w = n.width ?? 160;
    let h = n.height ?? 72;
    let style =
      "rounded=1;whiteSpace=wrap;html=1;fillColor=#18181b;strokeColor=#a78bfa;fontColor=#f4f4f5;strokeWidth=2;";

    if (n.nodeKind === "group") {
      w = n.width ?? 280;
      h = n.height ?? 200;
      const stroke = n.color || "#38bdf8";
      style = `rounded=1;whiteSpace=wrap;html=1;dashed=1;dashPattern=6 4;fillColor=none;strokeColor=${stroke};fontColor=${stroke};verticalAlign=top;align=left;spacingLeft=8;spacingTop=6;fontStyle=1;strokeWidth=2;`;
    } else if (n.nodeKind === "text") {
      w = n.width ?? 220;
      h = n.height ?? 34;
      style =
        "text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;whiteSpace=wrap;rounded=0;fontColor=#e4e4e7;";
    } else if (n.nodeKind === "pill") {
      w = n.width ?? 160;
      h = n.height ?? 56;
      const stroke = n.color || "#a855f7";
      style = `rounded=1;arcSize=50;whiteSpace=wrap;html=1;fillColor=#18181b;strokeColor=${stroke};fontColor=#f4f4f5;strokeWidth=2;`;
    } else if (n.nodeKind === "diamond") {
      w = n.width ?? 140;
      h = n.height ?? 90;
      const stroke = n.color || "#f59e0b";
      style = `rhombus;whiteSpace=wrap;html=1;fillColor=#18181b;strokeColor=${stroke};fontColor=#f4f4f5;strokeWidth=2;`;
    } else if (
      n.nodeKind === "cylinder" ||
      n.nodeKind === "hexagon" ||
      n.nodeKind === "cloud"
    ) {
      w = n.width ?? 120;
      h = n.height ?? 80;
      const stroke = n.color || "#38bdf8";
      const shape =
        n.nodeKind === "cylinder"
          ? "shape=cylinder3;boundedLbl=1;"
          : n.nodeKind === "hexagon"
          ? "shape=hexagon;perimeter=hexagonPerimeter2;"
          : "ellipse;shape=cloud;";
      style = `${shape}whiteSpace=wrap;html=1;fillColor=#18181b;strokeColor=${stroke};fontColor=#f4f4f5;strokeWidth=2;`;
    } else if (n.nodeKind === "image" && n.imageSrc) {
      w = n.width ?? 80;
      h = n.height ?? 90;
      style = `shape=image;verticalLabelPosition=bottom;verticalAlign=top;imageAspect=1;aspect=fixed;html=1;fontColor=#e4e4e7;image=${n.imageSrc.replace(
        ";base64",
        ""
      )};`;
    } else if (n.nodeKind === "box") {
      w = n.width ?? 170;
      h = n.height ?? 76;
      const stroke = n.color || "#38bdf8";
      style = `rounded=1;whiteSpace=wrap;html=1;fillColor=#18181b;strokeColor=${stroke};fontColor=#f4f4f5;strokeWidth=2;`;
    } else {
      const stroke =
        n.vendor === "aws"
          ? "#f59e0b"
          : n.vendor === "azure"
          ? "#38bdf8"
          : n.vendor === "gcp"
          ? "#10b981"
          : "#a78bfa";
      style = `rounded=1;whiteSpace=wrap;html=1;fillColor=#18181b;strokeColor=${stroke};fontColor=#f4f4f5;strokeWidth=2;`;
    }

    const fontExtra = `${n.fontSize ? `fontSize=${n.fontSize};` : ""}${
      n.bold || n.italic
        ? `fontStyle=${(n.bold ? 1 : 0) + (n.italic ? 2 : 0)};`
        : ""
    }${n.textColor ? `fontColor=${n.textColor};` : ""}${
      n.align ? `align=${n.align};` : ""
    }`;
    const frameExtra =
      n.nodeKind === "text"
        ? ""
        : `${n.fill ? `fillColor=${n.fill};` : ""}${
            n.color && (!n.nodeKind || n.nodeKind === "service")
              ? `strokeColor=${n.color};`
              : ""
          }${n.borderStyle && n.borderStyle !== "solid" ? "dashed=1;" : ""}${
            n.borderWidth ? `strokeWidth=${n.borderWidth};` : ""
          }`;
    style += frameExtra;
    style += fontExtra;

    return `        <mxCell id="${cid}" value="${escapeXml(
      label
    )}" style="${style}" vertex="1" parent="1">\n          <mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry" />\n        </mxCell>`;
  });

  const edgeCells = edges
    .filter((e) => cellIds.has(e.source) && cellIds.has(e.target))
    .map((e, idx) => {
      const eid = `edge_${nodes.length + idx + 2}`;
      const src = cellIds.get(e.source)!;
      const tgt = cellIds.get(e.target)!;
      const stroke = e.color || "#94a3b8";
      const edgeStyle =
        e.edgeType === "default" ? "curved=1;" : "edgeStyle=orthogonalEdgeStyle;rounded=1;";
      const dashed = e.dashed ? "dashed=1;" : "";
      const arrows = `${e.endArrow === false ? "endArrow=none;" : ""}${
        e.startArrow ? "startArrow=classic;" : ""
      }`;
      const width = `strokeWidth=${e.thickness ?? 2};`;
      const style = `${edgeStyle}${dashed}${arrows}orthogonalLoop=1;jettySize=auto;html=1;strokeColor=${stroke};fontColor=#e4e4e7;${width}`;
      return `        <mxCell id="${eid}" value="${escapeXml(
        e.label || ""
      )}" style="${style}" edge="1" parent="1" source="${src}" target="${tgt}">\n          <mxGeometry relative="1" as="geometry" />\n        </mxCell>`;
    });

  return `<mxfile host="devops-beat" modified="2026-12-12T00:00:00.000Z" agent="DevOps Beat" version="24.0.0">
  <diagram id="cloud-infra" name="Cloud Architecture">
    <mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1169" pageHeight="827" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
${[...nodeCells, ...edgeCells].join("\n")}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;
}

export function exportInfraToJson(
  nodes: InfraNodeItem[],
  edges: InfraEdgeItem[]
): string {
  return JSON.stringify({ version: 2, nodes, edges }, null, 2);
}

export function parseInfraFromJson(
  raw: string
): { nodes: InfraNodeItem[]; edges: InfraEdgeItem[] } | null {
  try {
    const parsed = JSON.parse(raw) as {
      nodes?: InfraNodeItem[];
      edges?: InfraEdgeItem[];
    };
    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
      return null;
    }
    return { nodes: parsed.nodes, edges: parsed.edges };
  } catch {
    return null;
  }
}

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
