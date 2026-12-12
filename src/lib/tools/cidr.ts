export type CloudProvider = "aws" | "azure" | "gcp";

export interface CidrInfo {
  valid: boolean;
  error?: string;
  cidr: string;
  network: string;
  broadcast: string;
  firstUsable: string;
  lastUsable: string;
  totalIps: number;
  usableIps: number;
  prefix: number;
  netInt: number;
}

export interface PlannedSubnet {
  name: string;
  tier: "Public" | "Private" | "Database";
  az: string;
  cidr: string;
  usableIps: number;
  range: string;
  isCustom?: boolean;
}

export interface CustomSubnetInput {
  name: string;
  tier: "Public" | "Private" | "Database";
  az: string;
  cidr: string;
}

function ipToInt(ip: string): number {
  const parts = ip.split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)
  ) {
    throw new Error(`Invalid IPv4 address: ${ip}`);
  }
  return (
    ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0
  );
}

function intToIp(int: number): string {
  return [
    (int >>> 24) & 255,
    (int >>> 16) & 255,
    (int >>> 8) & 255,
    int & 255,
  ].join(".");
}

export function parseCidr(input: string): CidrInfo {
  const trimmed = input.trim();
  const match = trimmed.match(/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/);
  if (!match) {
    return {
      valid: false,
      error: "Expected CIDR format like 10.0.0.0/16",
      cidr: trimmed,
      network: "",
      broadcast: "",
      firstUsable: "",
      lastUsable: "",
      totalIps: 0,
      usableIps: 0,
      prefix: 0,
      netInt: 0,
    };
  }

  try {
    const ipInt = ipToInt(match[1]);
    const prefix = Number(match[2]);
    if (!Number.isInteger(prefix) || prefix < 8 || prefix > 30) {
      throw new Error("Prefix must be between /8 and /30");
    }

    const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
    const netInt = (ipInt & mask) >>> 0;
    const totalIps = Math.pow(2, 32 - prefix);
    const bcastInt = (netInt + totalIps - 1) >>> 0;

    return {
      valid: true,
      cidr: `${intToIp(netInt)}/${prefix}`,
      network: intToIp(netInt),
      broadcast: intToIp(bcastInt),
      firstUsable: intToIp((netInt + 1) >>> 0),
      lastUsable: intToIp((bcastInt - 1) >>> 0),
      totalIps,
      usableIps: Math.max(0, totalIps - 2),
      prefix,
      netInt,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid CIDR",
      cidr: trimmed,
      network: "",
      broadcast: "",
      firstUsable: "",
      lastUsable: "",
      totalIps: 0,
      usableIps: 0,
      prefix: 0,
      netInt: 0,
    };
  }
}

function cidrRangesOverlap(a: CidrInfo, b: CidrInfo): boolean {
  const aStart = a.netInt;
  const aEnd = (a.netInt + a.totalIps - 1) >>> 0;
  const bStart = b.netInt;
  const bEnd = (b.netInt + b.totalIps - 1) >>> 0;
  return aStart <= bEnd && bStart <= aEnd;
}

function isInsideVpc(vpc: CidrInfo, sub: CidrInfo): boolean {
  const vpcStart = vpc.netInt;
  const vpcEnd = (vpc.netInt + vpc.totalIps - 1) >>> 0;
  const subStart = sub.netInt;
  const subEnd = (sub.netInt + sub.totalIps - 1) >>> 0;
  return subStart >= vpcStart && subEnd <= vpcEnd;
}

export function validateCustomSubnet(
  vpcCidr: string,
  input: CustomSubnetInput,
  existingSubnets: PlannedSubnet[],
  cloud: CloudProvider = "aws"
): { subnet?: PlannedSubnet; error?: string } {
  const vpc = parseCidr(vpcCidr);
  if (!vpc.valid) return { error: "Invalid VPC CIDR" };

  const sub = parseCidr(input.cidr);
  if (!sub.valid) return { error: sub.error || "Invalid subnet CIDR" };

  if (!isInsideVpc(vpc, sub)) {
    return { error: `${sub.cidr} is outside VPC ${vpc.cidr}` };
  }

  for (const ex of existingSubnets) {
    const exInfo = parseCidr(ex.cidr);
    if (exInfo.valid && cidrRangesOverlap(sub, exInfo)) {
      return { error: `${sub.cidr} overlaps with ${ex.name} (${ex.cidr})` };
    }
  }

  const reserved = cloud === "gcp" ? 4 : 5;
  const cleanName =
    input.name.trim().toLowerCase().replace(/[^a-z0-9-_]+/g, "-") ||
    `custom-${existingSubnets.length + 1}`;

  return {
    subnet: {
      name: cleanName,
      tier: input.tier,
      az: input.az || "custom",
      cidr: sub.cidr,
      usableIps: Math.max(0, sub.totalIps - reserved),
      range: `${sub.firstUsable} – ${sub.lastUsable}`,
      isCustom: true,
    },
  };
}

export function suggestNextFreeCidr(
  vpcCidr: string,
  existingSubnets: PlannedSubnet[],
  subnetPrefixOffset = 4
): string {
  const vpc = parseCidr(vpcCidr);
  if (!vpc.valid) return "";
  const targetPrefix = Math.min(28, vpc.prefix + subnetPrefixOffset);
  const slotCount = Math.pow(2, targetPrefix - vpc.prefix);
  const slotSize = Math.pow(2, 32 - targetPrefix);
  const existingInfos = existingSubnets
    .map((s) => parseCidr(s.cidr))
    .filter((i) => i.valid);

  for (let i = 0; i < slotCount; i++) {
    const candStart = (vpc.netInt + i * slotSize) >>> 0;
    const candCidr = `${intToIp(candStart)}/${targetPrefix}`;
    const candInfo = parseCidr(candCidr);
    if (
      candInfo.valid &&
      !existingInfos.some((ex) => cidrRangesOverlap(candInfo, ex))
    ) {
      return candCidr;
    }
  }
  return "";
}

export function checkVpnOverlap(
  vpcCidr: string,
  onPremCidr: string
): { valid: boolean; normalized?: string; error?: string } {
  const vpc = parseCidr(vpcCidr);
  if (!vpc.valid) return { valid: false, error: "Invalid VPC CIDR" };
  const onPrem = parseCidr(onPremCidr);
  if (!onPrem.valid) {
    return { valid: false, error: onPrem.error || "Invalid On-Premises CIDR" };
  }
  if (cidrRangesOverlap(vpc, onPrem)) {
    return {
      valid: false,
      error: `Overlap: ${onPrem.cidr} conflicts with VPC ${vpc.cidr}`,
    };
  }
  return { valid: true, normalized: onPrem.cidr };
}

export function planVpcSubnets(
  vpcCidr: string,
  azCount: 2 | 3 = 3,
  subnetPrefixOffset = 4,
  cloud: CloudProvider = "aws",
  options: {
    enableIgw?: boolean;
    enableNat?: boolean;
    enableVpn?: boolean;
    onPremCidr?: string;
    disabledSubnets?: string[];
    customSubnets?: CustomSubnetInput[];
  } = {}
): {
  info: CidrInfo;
  subnets: PlannedSubnet[];
  terraformLocals: string;
  reservedPerSubnet: number;
  cloudNote: string;
  vpnStatus?: { valid: boolean; normalized?: string; error?: string };
  error?: string;
} {
  const enableIgw = options.enableIgw ?? true;
  const enableNat = options.enableNat ?? true;
  const enableVpn = options.enableVpn ?? false;
  const onPremCidr = options.onPremCidr ?? "192.168.100.0/24";
  const disabledSet = new Set(options.disabledSubnets ?? []);
  const customInputs = options.customSubnets ?? [];
  const reservedPerSubnet = cloud === "gcp" ? 4 : 5;
  const cloudNote =
    cloud === "aws"
      ? "AWS reserves 5 IPs per subnet (.0, .1, .2, .3, .255). Subnets are AZ-scoped."
      : cloud === "azure"
      ? "Azure reserves 5 IPs per subnet (.0, .1, .2, .3, .255). Subnets are regional."
      : "GCP reserves 4 IPs per subnet (.0, .1, second-to-last, .255). Subnets are regional.";

  const info = parseCidr(vpcCidr);
  if (!info.valid) {
    return {
      info,
      subnets: [],
      terraformLocals: "",
      reservedPerSubnet,
      cloudNote,
      error: info.error,
    };
  }

  const targetPrefix = info.prefix + subnetPrefixOffset;
  if (targetPrefix > 28) {
    return {
      info,
      subnets: [],
      terraformLocals: "",
      reservedPerSubnet,
      cloudNote,
      error: `Subnet prefix /${targetPrefix} is too small (max /28). Reduce offset or use a larger VPC block.`,
    };
  }

  const totalSlots = Math.pow(2, subnetPrefixOffset);
  const regionsOrAzs =
    cloud === "aws"
      ? ["az-a", "az-b", "az-c"].slice(0, azCount)
      : cloud === "azure"
      ? ["region-primary"]
      : ["region-primary"];
  const neededSlots = regionsOrAzs.length * 3;
  if (totalSlots < neededSlots) {
    return {
      info,
      subnets: [],
      terraformLocals: "",
      reservedPerSubnet,
      cloudNote,
      error: `Need ${neededSlots} subnets, but +${subnetPrefixOffset} bits only yields ${totalSlots} subnets.`,
    };
  }

  const subnetSize = Math.pow(2, 32 - targetPrefix);
  const tiers: PlannedSubnet["tier"][] = ["Public", "Private", "Database"];
  const subnets: PlannedSubnet[] = [];

  let slotIndex = 0;
  for (const tier of tiers) {
    for (const scope of regionsOrAzs) {
      const subNetInt = (info.netInt + slotIndex * subnetSize) >>> 0;
      const subBcast = (subNetInt + subnetSize - 1) >>> 0;
      subnets.push({
        name: `${cloud}-${tier.toLowerCase()}-${scope}`,
        tier,
        az: scope,
        cidr: `${intToIp(subNetInt)}/${targetPrefix}`,
        usableIps: Math.max(0, subnetSize - reservedPerSubnet),
        range: `${intToIp((subNetInt + 1) >>> 0)} – ${intToIp((subBcast - 1) >>> 0)}`,
      });
      slotIndex++;
    }
  }

  for (const custom of customInputs) {
    const validated = validateCustomSubnet(info.cidr, custom, subnets, cloud);
    if (validated.subnet) {
      subnets.push(validated.subnet);
    }
  }

  const byTier = (t: PlannedSubnet["tier"]) =>
    subnets
      .filter((s) => s.tier === t && !disabledSet.has(s.name))
      .map((s) => `    "${s.cidr}", # ${s.name}`)
      .join("\n");

  const vpnStatus = enableVpn ? checkVpnOverlap(info.cidr, onPremCidr) : undefined;
  const vpnResourceComment =
    cloud === "aws"
      ? "# Pair with aws_vpn_gateway + aws_customer_gateway"
      : cloud === "azure"
      ? "# Pair with azurerm_virtual_network_gateway (GatewaySubnet)"
      : "# Pair with google_compute_ha_vpn_gateway + Cloud Router";

  const blockName = cloud === "azure" ? "vnet_cidr" : "vpc_cidr";
  const terraformLocals = `locals {
  cloud              = "${cloud}"
  ${blockName}           = "${info.cidr}"
  enable_igw         = ${enableIgw}
  enable_nat_gateway = ${enableNat}
  enable_s2s_vpn     = ${enableVpn}${
    enableVpn && vpnStatus?.valid
      ? `\n  on_prem_cidr       = "${vpnStatus.normalized}" ${vpnResourceComment}`
      : ""
  }

  public_subnets = [
${byTier("Public")}
  ]

  private_subnets = [
${byTier("Private")}
  ]

  database_subnets = [
${byTier("Database")}
  ]
}`;

  return { info, subnets, terraformLocals, reservedPerSubnet, cloudNote, vpnStatus };
}
