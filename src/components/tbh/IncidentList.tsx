import type { Asset } from "@/lib/asset-registry";
import { assessBusinessRisk } from "@/lib/business-risk";
import { correlationMinutes, type Incident } from "@/lib/correlation-engine";
import { planResponse } from "@/lib/response-plan";

export function IncidentList({ incidents, assets }: { incidents: Incident[]; assets: Asset[] }) {
  const assetNames = new Map(assets.map(({ id, name }) => [id, name]));

  return (
    <section
      aria-labelledby="incidents-heading"
      className="mt-6 rounded-xl border bg-card p-5 sm:p-6"
    >
      <h2 id="incidents-heading" className="text-lg font-semibold text-navy">
        Incidents ({incidents.length})
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Findings within {correlationMinutes} minutes of one another are grouped when they share an
        asset or the assets have a direct dependency.
      </p>
      {incidents.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          No incidents detected in recorded events.
        </p>
      )}
      {incidents.length > 0 && (
        <ul className="mt-4 space-y-3">
          {incidents.map((incident) => {
            const risk = assessBusinessRisk(incident, assets);
            const response = planResponse(incident, risk.severity);
            const assetIds = new Set(incident.evidence.map(({ event }) => event.assetId));
            const affected = Array.from(assetIds, (id) => assetNames.get(id) ?? "Unknown asset");
            return (
              <li key={incident.id} className="rounded-lg border p-4 text-sm">
                <details>
                  <summary className="cursor-pointer break-words font-semibold text-navy">
                    {risk.severity} · {affected.join(", ")} · {incident.evidence.length}{" "}
                    {incident.evidence.length === 1 ? "finding" : "findings"}
                  </summary>
                  <p className="mt-3 text-muted-foreground">
                    Risk score {risk.score}/100 ({risk.evidenceScore} from the strongest finding +{" "}
                    {risk.impactScore} from the highest affected asset priority).
                  </p>
                  <h3 className="mt-3 font-medium">Affected business operations</h3>
                  {risk.operations.length ? (
                    <ul className="mt-1 space-y-1 text-muted-foreground">
                      {risk.operations.map(({ asset, purpose, direct }) => (
                        <li key={asset.id} className="break-words">
                          {asset.name} (
                          {direct ? "finding recorded" : "potential dependency impact"}) · {purpose}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-muted-foreground">
                      No registered business applications are linked to these findings.
                    </p>
                  )}
                  <h3 className="mt-3 font-medium">Event evidence</h3>
                  <ul className="mt-1 space-y-1 text-muted-foreground">
                    {incident.evidence.map(({ event, finding }) => (
                      <li key={event.id} className="break-words">
                        <time dateTime={event.recordedAt}>
                          {new Date(event.recordedAt).toLocaleString()}
                        </time>
                        {" · "}
                        {assetNames.get(event.assetId) ?? "Unknown asset"}
                        {" · "}
                        {finding.reason}
                      </li>
                    ))}
                  </ul>
                  <h3 className="mt-3 font-medium">Response plan</h3>
                  <p className="mt-1 text-muted-foreground">
                    Respond by{" "}
                    <time dateTime={response.deadlineAt}>
                      {new Date(response.deadlineAt).toLocaleString()}
                    </time>
                  </p>
                  <ol className="mt-1 list-decimal space-y-1 pl-5 text-muted-foreground">
                    {response.steps.map(({ source, instruction }) => (
                      <li key={source}>{instruction}</li>
                    ))}
                    <li>
                      Get approval before applying a change. Record the outcome and verify recovery.
                    </li>
                  </ol>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
