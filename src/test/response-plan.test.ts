import { describe, expect, it } from "vitest";
import type { AssetEvent } from "@/lib/asset-events";
import { correlateEvents } from "@/lib/correlation-engine";
import { detectEvents } from "@/lib/detection-engine";
import { planResponse } from "@/lib/response-plan";

describe("Response plan", () => {
  it("starts deadlines at the first finding and gives one set of checks per event source", () => {
    const down: AssetEvent = {
      id: "first",
      assetId: "portal",
      recordedAt: "2026-12-02T12:00:00.000Z",
      kind: "Application health",
      status: "Down",
    };
    const events: AssetEvent[] = [
      down,
      { ...down, id: "second", recordedAt: "2026-12-02T12:01:00.000Z" },
      {
        id: "third",
        assetId: "portal",
        recordedAt: "2026-12-02T12:02:00.000Z",
        kind: "System metrics",
        cpu: 95,
        memory: 30,
        disk: 30,
      },
    ];
    const [incident] = correlateEvents(events, detectEvents(events), []);
    expect(incident).toBeDefined();
    expect(planResponse(incident!, "Critical").deadlineAt).toBe("2026-12-02T13:00:00.000Z");
    expect(planResponse(incident!, "High").deadlineAt).toBe("2026-12-02T16:00:00.000Z");
    const plan = planResponse(incident!, "Medium");
    expect(plan.deadlineAt).toBe("2026-12-03T12:00:00.000Z");
    expect(plan.steps.map(({ source }) => source)).toEqual([
      "Application health",
      "System metrics",
    ]);
  });
});
