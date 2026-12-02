import type { AssetEvent } from "./asset-events";
import type { Asset } from "./asset-registry";
import type { Finding } from "./detection-engine";

type Evidence = { event: AssetEvent; finding: Finding };
export type Incident = { id: string; evidence: Evidence[] };
export const correlationMinutes = 15;
const windowMs = correlationMinutes * 60_000;

export function correlateEvents(
  events: readonly AssetEvent[],
  findings: ReadonlyMap<string, Finding>,
  assets: readonly Asset[],
): Incident[] {
  const relatedAssets = new Map<string, Set<string>>();
  for (const asset of assets) relatedAssets.set(asset.id, new Set([asset.id]));
  for (const asset of assets) {
    for (const dependency of asset.dependencies) {
      relatedAssets.get(asset.id)?.add(dependency);
      relatedAssets.get(dependency)?.add(asset.id);
    }
  }

  const evidence = events
    .flatMap((event) => {
      const finding = findings.get(event.id);
      return finding ? [{ event, finding }] : [];
    })
    .sort(
      (a, b) =>
        a.event.recordedAt.localeCompare(b.event.recordedAt) ||
        a.event.id.localeCompare(b.event.id),
    );

  const parents = new Map<string, string>();
  const latest = new Map<string, AssetEvent>();
  function root(id: string) {
    while (parents.has(id)) {
      const parent = parents.get(id)!;
      const grandparent = parents.get(parent);
      if (grandparent) parents.set(id, grandparent);
      id = parent;
    }
    return id;
  }

  for (const { event } of evidence) {
    for (const assetId of relatedAssets.get(event.assetId) ?? [event.assetId]) {
      const previous = latest.get(assetId);
      if (!previous || Date.parse(event.recordedAt) - Date.parse(previous.recordedAt) > windowMs)
        continue;
      const currentRoot = root(event.id);
      const previousRoot = root(previous.id);
      if (currentRoot !== previousRoot) parents.set(currentRoot, previousRoot);
    }
    latest.set(event.assetId, event);
  }

  const groups = new Map<string, Evidence[]>();
  for (const item of evidence) {
    const key = root(item.event.id);
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }
  return Array.from(groups.values(), (group) => ({ id: group[0]!.event.id, evidence: group })).sort(
    (a, b) =>
      b.evidence.at(-1)!.event.recordedAt.localeCompare(a.evidence.at(-1)!.event.recordedAt),
  );
}
