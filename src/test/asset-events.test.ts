import { afterEach, describe, expect, it } from "vitest";
import { readEvents, recordEvent } from "@/lib/asset-events";
import { saveAsset } from "@/lib/asset-registry";

function registerAsset() {
  saveAsset(localStorage, {
    id: "portal",
    name: "Employee portal",
    platform: "Internal Employee Portal",
    priority: "Medium",
    sources: [],
    dependencies: [],
  });
}

afterEach(() => localStorage.clear());

describe("Asset events", () => {
  it("saves all three event types with a timestamp and numeric metrics", () => {
    registerAsset();
    recordEvent(localStorage, {
      assetId: "portal",
      kind: "Security logs",
      severity: "High",
      message: "Repeated login failures",
    });
    recordEvent(localStorage, {
      assetId: "portal",
      kind: "System metrics",
      cpu: "0",
      memory: "68.5",
      disk: "90",
    });
    recordEvent(localStorage, {
      assetId: "portal",
      kind: "Application health",
      status: "Down",
      latencyMs: "",
    });
    const events = readEvents(localStorage);
    expect(events).toMatchObject([
      { kind: "Application health", status: "Down" },
      { kind: "System metrics", cpu: 0, memory: 68.5, disk: 90 },
      { kind: "Security logs", severity: "High", message: "Repeated login failures" },
    ]);
    expect(
      events.every(
        (event) => event.assetId === "portal" && Number.isFinite(Date.parse(event.recordedAt)),
      ),
    ).toBe(true);
  });

  it("rejects missing assets and invalid measurements without recording an event", () => {
    const metrics = {
      assetId: "portal",
      kind: "System metrics",
      cpu: "10",
      memory: "50",
      disk: "20",
    };
    expect(() => recordEvent(localStorage, metrics)).toThrow("Select a registered asset.");
    registerAsset();
    expect(() => recordEvent(localStorage, { ...metrics, cpu: "" })).toThrow();
    expect(() => recordEvent(localStorage, { ...metrics, disk: "101" })).toThrow();
    expect(readEvents(localStorage)).toEqual([]);
  });
});
