import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ZodError } from "zod";
import { IncidentList } from "@/components/tbh/IncidentList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { readRegistry, type Asset } from "@/lib/asset-registry";
import { detectEvents } from "@/lib/detection-engine";
import { correlateEvents } from "@/lib/correlation-engine";
import {
  eventKinds,
  healthStates,
  readEvents,
  recordEvent,
  severities,
  type AssetEvent,
} from "@/lib/asset-events";

export const Route = createFileRoute("/events")({
  head: () => ({ meta: [{ title: "Data Sources — TrackBeforeHack" }] }),
  component: DataSources,
});

const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";
const labelClass = "grid gap-2 text-sm font-medium";

function describe(event: AssetEvent) {
  switch (event.kind) {
    case "Security logs":
      return `${event.severity} · ${event.message}`;
    case "System metrics":
      return `CPU ${event.cpu}% · Memory ${event.memory}% · Disk ${event.disk}%`;
    case "Application health":
      return event.latencyMs === undefined
        ? event.status
        : `${event.status} · ${event.latencyMs} ms response time`;
  }
}

function DataSources() {
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [events, setEvents] = useState<AssetEvent[]>([]);
  const [kind, setKind] = useState<AssetEvent["kind"]>("Security logs");
  const [filter, setFilter] = useState("");
  const [findingsOnly, setFindingsOnly] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = readEvents(window.localStorage);
      setAssets(readRegistry(window.localStorage));
      setEvents(saved);
    } catch {
      setError("The saved data couldn't be read in this browser.");
    }
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      setEvents(recordEvent(window.localStorage, Object.fromEntries(new FormData(form))));
      form.reset();
      setFilter("");
      setFindingsOnly(false);
      setError("");
    } catch (problem) {
      setError(
        problem instanceof ZodError
          ? "Check that the event fields are complete and the values are in range."
          : "The event couldn't be saved. Check your asset selection and browser storage.",
      );
    }
  }

  const findings = detectEvents(events);
  const incidents = correlateEvents(events, findings, assets ?? []);
  const visible = events.filter(
    (event) => (!filter || event.kind === filter) && (!findingsOnly || findings.has(event.id)),
  );
  const assetNames = new Map(assets?.map(({ id, name }) => [id, name]));

  return (
    <main className="min-h-screen bg-muted/40 px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <Link to="/dashboard" className="text-sm font-medium text-brand hover:underline">
          Back to dashboard
        </Link>
        <h1 className="mt-3 text-3xl font-bold text-navy">Data Sources</h1>
        <Link
          to="/response"
          className="mt-2 inline-flex text-sm font-medium text-brand hover:underline"
        >
          Shared incident response
        </Link>
        <p className="mt-2 text-sm text-muted-foreground">
          Record prototype events manually. Entries are saved in this browser.
        </p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
        <div id="incidents">
          {assets !== null && <IncidentList incidents={incidents} assets={assets} />}
        </div>
        {assets !== null && (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
            <section className="rounded-xl border bg-card p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-navy">Record an event</h2>
              {assets.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  <Link to="/assets" className="font-medium text-brand underline">
                    Register an asset
                  </Link>{" "}
                  to record its events.
                </p>
              ) : (
                <form onSubmit={save} className="mt-4 space-y-4">
                  <label className={labelClass}>
                    Asset
                    <select name="assetId" className={selectClass} required defaultValue="">
                      <option value="">Select an asset</option>
                      {assets.map((asset) => (
                        <option key={asset.id} value={asset.id}>
                          {asset.name} ({asset.platform})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={labelClass}>
                    Data source
                    <select
                      name="kind"
                      value={kind}
                      className={selectClass}
                      onChange={(event) => {
                        const selected = eventKinds.find(
                          (value) => value === event.currentTarget.value,
                        );
                        if (selected) setKind(selected);
                      }}
                    >
                      {eventKinds.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  {kind === "Security logs" && (
                    <>
                      <label className={labelClass}>
                        Severity
                        <select name="severity" className={selectClass}>
                          {severities.map((level) => (
                            <option key={level}>{level}</option>
                          ))}
                        </select>
                      </label>
                      <label className={labelClass}>
                        Message
                        <Textarea name="message" required maxLength={500} />
                      </label>
                    </>
                  )}
                  {kind === "System metrics" && (
                    <div className="grid gap-3 sm:grid-cols-3">
                      {(
                        [
                          ["cpu", "CPU"],
                          ["memory", "Memory"],
                          ["disk", "Disk"],
                        ] as const
                      ).map(([name, label]) => (
                        <label key={name} className={labelClass}>
                          {label} (%)
                          <Input name={name} type="number" min="0" max="100" step="any" required />
                        </label>
                      ))}
                    </div>
                  )}
                  {kind === "Application health" && (
                    <>
                      <label className={labelClass}>
                        Status
                        <select name="status" className={selectClass}>
                          {healthStates.map((status) => (
                            <option key={status}>{status}</option>
                          ))}
                        </select>
                      </label>
                      <label className={labelClass}>
                        Response time in ms (optional)
                        <Input name="latencyMs" type="number" min="0" />
                      </label>
                    </>
                  )}
                  <Button type="submit">Save event</Button>
                </form>
              )}
            </section>
            <section className="min-w-0 rounded-xl border bg-card p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-navy">Event feed</h2>
              <label className={`mt-4 ${labelClass}`}>
                Filter by source
                <select
                  className={selectClass}
                  value={filter}
                  onChange={(event) => setFilter(event.currentTarget.value)}
                >
                  <option value="">All sources</option>
                  {eventKinds.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="mt-4 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-brand"
                  checked={findingsOnly}
                  onChange={(event) => setFindingsOnly(event.currentTarget.checked)}
                />
                Show only flagged events ({findings.size})
              </label>
              {visible.length === 0 && (
                <p className="mt-4 text-sm text-muted-foreground">No events to show.</p>
              )}
              <ul className="mt-4 space-y-3" aria-live="polite">
                {visible.map((event) => {
                  const finding = findings.get(event.id);
                  return (
                    <li key={event.id} className="rounded-lg border p-4 text-sm">
                      <p className="break-words font-semibold text-navy">
                        {assetNames.get(event.assetId) ?? "Unknown asset"} · {event.kind}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap break-words">{describe(event)}</p>
                      {finding && (
                        <div className="mt-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2">
                          <p className="font-semibold">
                            {finding.category} · {finding.severity}
                          </p>
                          <p className="mt-1">{finding.reason}</p>
                        </div>
                      )}
                      <time
                        className="mt-1 block text-xs text-muted-foreground"
                        dateTime={event.recordedAt}
                      >
                        {new Date(event.recordedAt).toLocaleString()}
                      </time>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
