import { platformCatalog, type Asset } from "./asset-registry";
import type { Incident } from "./correlation-engine";
import type { Finding } from "./detection-engine";

const evidencePoints = { Medium: 35, High: 60, Critical: 85 } satisfies Record<
  Finding["severity"],
  number
>;
const priorityPoints = { Medium: 5, High: 10, Critical: 15 } satisfies Record<
  Asset["priority"],
  number
>;
const operationsByPlatform = new Map<string, string>(
  (
    platformCatalog.find(({ category }) => category === "Business applications")?.platforms ?? []
  ).map(([name, purpose]) => [name, purpose]),
);

export function assessBusinessRisk(incident: Incident, assets: readonly Asset[]) {
  const direct = new Set(incident.evidence.map(({ event }) => event.assetId));
  const dependents = new Map<string, string[]>();
  for (const asset of assets) {
    for (const dependency of asset.dependencies) {
      const linked = dependents.get(dependency) ?? [];
      linked.push(asset.id);
      dependents.set(dependency, linked);
    }
  }
  const affectedIds = new Set(direct);
  for (const id of affectedIds) {
    for (const dependent of dependents.get(id) ?? []) affectedIds.add(dependent);
  }

  const affectedAssets = assets.filter(({ id }) => affectedIds.has(id));
  const evidenceScore = Math.max(
    0,
    ...incident.evidence.map(({ finding }) => evidencePoints[finding.severity]),
  );
  const impactScore = Math.max(
    0,
    ...affectedAssets.map(({ priority }) => priorityPoints[priority]),
  );
  const score = Math.min(100, evidenceScore + impactScore);
  return {
    score,
    severity: (score >= 75
      ? "Critical"
      : score >= 50
        ? "High"
        : "Medium") as Finding["severity"],
    evidenceScore,
    impactScore,
    operations: affectedAssets.flatMap((asset) => {
      const purpose = operationsByPlatform.get(asset.platform);
      return purpose ? [{ asset, purpose, direct: direct.has(asset.id) }] : [];
    }),
  };
}
