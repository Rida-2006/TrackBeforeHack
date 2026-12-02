import type { assessBusinessRisk } from "./business-risk";
import type { Incident } from "./correlation-engine";

type Severity = ReturnType<typeof assessBusinessRisk>["severity"];
const responseHours = { Critical: 1, High: 4, Medium: 24 } satisfies Record<Severity, number>;

const guidance = {
  "Security logs":
    "Review the original security logs, confirm the activity with the asset owner, and preserve evidence before making changes.",
  "System metrics":
    "Check CPU, memory, and disk trends and review recent changes. Identify the resource or workload responsible before applying a fix.",
  "Application health":
    "Check the health endpoint, application logs, and upstream dependencies. Verify recovery with a fresh health check after the fix.",
} as const;

export function planResponse(incident: Incident, severity: Severity) {
  const deadlineAt = new Date(
    Date.parse(incident.evidence[0]!.event.recordedAt) + responseHours[severity] * 3_600_000,
  ).toISOString();
  const sources = new Set(incident.evidence.map(({ event }) => event.kind));
  return {
    deadlineAt,
    steps: Array.from(sources, (source) => ({ source, instruction: guidance[source] })),
  };
}
