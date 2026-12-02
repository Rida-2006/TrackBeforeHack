import { describe, expect, it } from "vitest";
import type { AssetEvent } from "@/lib/asset-events";
import type { Asset } from "@/lib/asset-registry";
import { assessBusinessRisk } from "@/lib/business-risk";
import { correlateEvents } from "@/lib/correlation-engine";
import { detectEvents } from "@/lib/detection-engine";

const assets: Asset[] = [
  {
    id: "aws",
    name: "AWS account",
    platform: "AWS",
    priority: "High",
    dependencies: [],
    sources: [],
  },
  {
    id: "database",
    name: "Warehouse database",
    platform: "PostgreSQL",
    priority: "High",
    dependencies: ["aws"],
    sources: [],
  },
  {
    id: "inventory",
    name: "Stock tracker",
    platform: "Inventory Management System",
    priority: "Critical",
    dependencies: ["database"],
    sources: [],
  },
  {
    id: "crm",
    name: "Customer records",
    platform: "CRM",
    priority: "High",
    dependencies: [],
    sources: [],
  },
];

function metric(id: string, minute: number, assetId: string, cpu = 95): AssetEvent {
  return {
    id,
    assetId,
    recordedAt: new Date(Date.UTC(2026, 11, 2, 12, minute)).toISOString(),
    kind: "System metrics",
    cpu,
    memory: 50,
    disk: 50,
  };
}

describe("Incident analysis", () => {
  it("groups related findings within 15 minutes and excludes unflagged, unrelated and later events", () => {
    const cloud = metric("cloud", 0, "aws");
    const database = metric("db", 15, "database");
    const app: AssetEvent = {
      ...metric("down", 17, "inventory"),
      kind: "Application health",
      status: "Down",
    };
    const events = [
      app,
      metric("future", 34, "inventory"),
      metric("unrelated", 12, "crm"),
      cloud,
      database,
      metric("healthy", 5, "aws", 20),
    ];
    const incidents = correlateEvents(events, detectEvents(events), assets);
    expect(incidents.map(({ evidence }) => evidence.map(({ event }) => event.id))).toEqual([
      ["future"],
      ["cloud", "db", "down"],
      ["unrelated"],
    ]);
  });

  it("raises risk for a critical downstream business operation and handles cyclic links", () => {
    const cyclic = assets.map((asset) =>
      asset.id === "aws" ? { ...asset, dependencies: ["database"] } : asset,
    );
    const events = [metric("cloud", 0, "aws")];
    const [incident] = correlateEvents(events, detectEvents(events), cyclic);
    expect(assessBusinessRisk(incident!, cyclic)).toMatchObject({
      score: 75,
      severity: "Critical",
      evidenceScore: 60,
      impactScore: 15,
      operations: [
        {
          asset: { id: "inventory" },
          direct: false,
          purpose: "Stock levels, warehouse and product tracking",
        },
      ],
    });
    const appEvents = [metric("app", 0, "inventory")];
    const [appIncident] = correlateEvents(appEvents, detectEvents(appEvents), assets);
    expect(assessBusinessRisk(appIncident!, assets).operations).toMatchObject([
      { asset: { id: "inventory" }, direct: true },
    ]);
  });
});
