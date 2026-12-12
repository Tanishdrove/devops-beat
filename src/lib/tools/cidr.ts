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

export function planVpcSubnets(
  vpcCidr: string,
  azCount: 2 | 3 = 3,
  subnetPrefixOffset = 4
): {
  info: CidrInfo;
  subnets: PlannedSubnet[];
  terraformLocals: string;
  error?: string;
} {
  const info = parseCidr(vpcCidr);
  if (!info.valid) {
    return { info, subnets: [], terraformLocals: "", error: info.error };
  }

  const targetPrefix = info.prefix + subnetPrefixOffset;
  if (targetPrefix > 28) {
    return {
      info,
      subnets: [],
      terraformLocals: "",
      error: `Subnet prefix /${targetPrefix} is too small (max /28). Reduce offset or use a larger VPC block.`,
    };
  }

  const totalSlots = Math.pow(2, subnetPrefixOffset);
  const neededSlots = azCount * 3;
  if (totalSlots < neededSlots) {
    return {
      info,
      subnets: [],
      terraformLocals: "",
      error: `Need ${neededSlots} subnets (${azCount} AZs × 3 tiers), but +${subnetPrefixOffset} bits only yields ${totalSlots} subnets.`,
    };
  }

  const subnetSize = Math.pow(2, 32 - targetPrefix);
  const azLabels = ["a", "b", "c"].slice(0, azCount);
  const tiers: PlannedSubnet["tier"][] = ["Public", "Private", "Database"];
  const subnets: PlannedSubnet[] = [];

  let slotIndex = 0;
  for (const tier of tiers) {
    for (const az of azLabels) {
      const subNetInt = (info.netInt + slotIndex * subnetSize) >>> 0;
      const subBcast = (subNetInt + subnetSize - 1) >>> 0;
      subnets.push({
        name: `${tier.toLowerCase()}-az-${az}`,
        tier,
        az: `az-${az}`,
        cidr: `${intToIp(subNetInt)}/${targetPrefix}`,
        usableIps: Math.max(0, subnetSize - 2),
        range: `${intToIp((subNetInt + 1) >>> 0)} – ${intToIp((subBcast - 1) >>> 0)}`,
      });
      slotIndex++;
    }
  }

  const byTier = (t: PlannedSubnet["tier"]) =>
    subnets
      .filter((s) => s.tier === t)
      .map((s) => `    "${s.cidr}", # ${s.name}`)
      .join("\n");

  const terraformLocals = `locals {
  vpc_cidr = "${info.cidr}"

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

  return { info, subnets, terraformLocals };
}
