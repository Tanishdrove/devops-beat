export interface EnvEntry {
  key: string;
  value: string;
}

export function parseEnvEntries(envText: string): EnvEntry[] {
  const entries: EnvEntry[] = [];
  for (const rawLine of envText.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key) entries.push({ key, value });
  }
  return entries;
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function envToK8sSecretYaml(
  envText: string,
  secretName = "app-secrets",
  namespace = "default"
): string {
  const entries = parseEnvEntries(envText);
  if (entries.length === 0) return "";
  const dataLines = entries
    .map((e) => `  ${e.key}: ${toBase64Utf8(e.value)}`)
    .join("\n");

  return `apiVersion: v1
kind: Secret
metadata:
  name: ${secretName}
  namespace: ${namespace}
type: Opaque
data:
${dataLines}`;
}

export function envToGhSecretCli(envText: string): string {
  const entries = parseEnvEntries(envText);
  if (entries.length === 0) return "";
  return entries
    .map((e) => `gh secret set ${e.key} --body '${e.value.replace(/'/g, "'\\''")}'`)
    .join("\n");
}

export function envToAzKeyVaultCli(
  envText: string,
  vaultName = "my-keyvault"
): string {
  const entries = parseEnvEntries(envText);
  if (entries.length === 0) return "";
  return entries
    .map((e) => {
      const kvName = e.key.toLowerCase().replace(/[^a-z0-9-]/g, "-");
      return `az keyvault secret set --vault-name ${vaultName} --name "${kvName}" --value '${e.value.replace(/'/g, "'\\''")}'`;
    })
    .join("\n");
}
