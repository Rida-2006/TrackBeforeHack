import type { AssetEvent } from "./asset-events";

export type Finding = {
  category: "Suspicious activity" | "Operational failure";
  severity: "Medium" | "High" | "Critical";
  reason: string;
};

const loginFailure =
  /\b(?:failed (?:login|logon|sign-in|authentication)|(?:login|logon|sign-in|authentication) fail(?:ed|ure|ures))\b/i;
const failureWindowMs = 5 * 60_000;
const failureThreshold = 3;
const utilizationThreshold = 90;
const latencyThresholdMs = 1000;

export function detectEvents(events: readonly AssetEvent[]): Map<string, Finding> {
  const findings = new Map<string, Finding>();
  const recentFailures = new Map<string, number[]>();
  const chronological = [...events]
    .reverse()
    .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));

  for (const event of chronological) {
    if (event.kind === "Security logs") {
      let reason =
        event.severity === "High" || event.severity === "Critical"
          ? `${event.severity}-severity security log`
          : "";

      if (loginFailure.test(event.message)) {
        const time = Date.parse(event.recordedAt);
        const failures = (recentFailures.get(event.assetId) ?? []).filter(
          (previous) => time - previous <= failureWindowMs,
        );
        failures.push(time);
        if (failures.length === failureThreshold) {
          const repeated = "3 failed sign-ins on this asset within 5 minutes";
          reason = reason ? `${reason}. ${repeated}.` : repeated;
        }
        recentFailures.set(event.assetId, failures.slice(-failureThreshold));
      }

      if (reason) {
        findings.set(event.id, {
          category: "Suspicious activity",
          severity: event.severity === "Critical" ? "Critical" : "High",
          reason,
        });
      }
    } else if (event.kind === "System metrics") {
      const metrics = [
        { name: "CPU", value: event.cpu },
        { name: "Memory", value: event.memory },
        { name: "Disk", value: event.disk },
      ].filter(({ value }) => value >= utilizationThreshold);
      if (metrics.length) {
        findings.set(event.id, {
          category: "Operational failure",
          severity: "High",
          reason: `${metrics.map(({ name, value }) => `${name} ${value}%`).join(", ")} at or above the ${utilizationThreshold}% threshold`,
        });
      }
    } else if (event.status !== "Healthy" || (event.latencyMs ?? 0) >= latencyThresholdMs) {
      findings.set(event.id, {
        category: "Operational failure",
        severity: event.status === "Down" ? "Critical" : "Medium",
        reason:
          event.status === "Healthy"
            ? `Response time ${event.latencyMs} ms reached the ${latencyThresholdMs} ms threshold`
            : `Application reported as ${event.status.toLowerCase()}`,
      });
    }
  }
  return findings;
}
