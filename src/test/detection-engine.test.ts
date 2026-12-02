import { describe, expect, it } from "vitest";
import type { AssetEvent } from "@/lib/asset-events";
import { detectEvents } from "@/lib/detection-engine";

function eventAt(id: string, minute: number, assetId = "portal") {
  return { id, assetId, recordedAt: new Date(Date.UTC(2026, 11, 2, 12, minute)).toISOString() };
}

function loginFailure(id: string, minute: number, assetId?: string): AssetEvent {
  return {
    ...eventAt(id, minute, assetId),
    kind: "Security logs",
    severity: "Low",
    message: "Failed login",
  };
}

describe("Detection engine", () => {
  it("flags high-severity logs and repeated sign-in failures per asset within five minutes", () => {
    const findings = detectEvents([
      {
        ...eventAt("critical", 16),
        kind: "Security logs",
        severity: "Critical",
        message: "Endpoint alert",
      },
      loginFailure("fourth", 15),
      loginFailure("third", 15),
      loginFailure("different-asset", 13, "another-asset"),
      loginFailure("second", 12),
      loginFailure("first", 10),
      loginFailure("too-old", 0),
    ]);
    expect([...findings.keys()]).toEqual(["third", "critical"]);
    expect(findings.get("critical")).toMatchObject({
      category: "Suspicious activity",
      severity: "Critical",
    });
    expect(findings.get("third")).toMatchObject({
      category: "Suspicious activity",
      severity: "High",
    });
  });

  it("flags threshold breaches, degradation and downtime while leaving normal readings clear", () => {
    const findings = detectEvents([
      { ...eventAt("metrics", 0), kind: "System metrics", cpu: 90, memory: 50, disk: 95 },
      { ...eventAt("normal", 1), kind: "System metrics", cpu: 89.9, memory: 40, disk: 50 },
      { ...eventAt("slow", 2), kind: "Application health", status: "Healthy", latencyMs: 1000 },
      { ...eventAt("healthy", 3), kind: "Application health", status: "Healthy", latencyMs: 999 },
      { ...eventAt("degraded", 4), kind: "Application health", status: "Degraded" },
      { ...eventAt("down", 5), kind: "Application health", status: "Down" },
    ]);
    expect([...findings.keys()]).toEqual(["metrics", "slow", "degraded", "down"]);
    expect(findings.get("metrics")?.reason).toContain("CPU 90%, Disk 95%");
    expect(findings.get("down")).toMatchObject({
      category: "Operational failure",
      severity: "Critical",
    });
  });
});
