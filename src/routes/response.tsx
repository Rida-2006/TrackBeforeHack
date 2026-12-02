import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { readEvents } from "@/lib/asset-events";
import { readRegistry } from "@/lib/asset-registry";
import { assessBusinessRisk } from "@/lib/business-risk";
import { correlateEvents } from "@/lib/correlation-engine";
import { detectEvents } from "@/lib/detection-engine";
import {
  getResponseClient,
  type PublishIncident,
  type ResponseFix,
  type ResponseIncident,
  type ResponseRole,
} from "@/lib/response-client";
import { planResponse } from "@/lib/response-plan";

export const Route = createFileRoute("/response")({
  ssr: false,
  head: () => ({ meta: [{ title: "Incident Response — TrackBeforeHack" }] }),
  component: ResponsePage,
});

function localDrafts(): PublishIncident[] {
  const assets = readRegistry(localStorage);
  const events = readEvents(localStorage);
  const names = new Map(assets.map(({ id, name }) => [id, name]));
  return correlateEvents(events, detectEvents(events), assets).map((incident) => {
    const risk = assessBusinessRisk(incident, assets);
    const plan = planResponse(incident, risk.severity);
    const title = new Set(
      incident.evidence.map(({ event }) => names.get(event.assetId) ?? "Unknown asset"),
    );
    return {
      p_source_id: incident.id,
      p_title: [...title].join(", ").slice(0, 500),
      p_severity: risk.severity,
      p_deadline_at: plan.deadlineAt,
      p_guidance: plan.steps.map(({ instruction }) => instruction).join("\n"),
    };
  });
}

function ResponsePage() {
  const [role, setRole] = useState<ResponseRole | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [incidents, setIncidents] = useState<ResponseIncident[]>([]);
  const [fixes, setFixes] = useState<ResponseFix[]>([]);
  const [drafts, setDrafts] = useState<PublishIncident[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const client = getResponseClient();

  const loadWorkspace = useCallback(async () => {
    if (!client) return;
    setRole(null);
    setIncidents([]);
    setFixes([]);
    setDrafts([]);
    const session = await client.auth.getSession();
    if (session.error) throw session.error;
    setSignedIn(Boolean(session.data.session));
    if (!session.data.session) return;
    const membership = await client
      .from("response_members")
      .select("role")
      .maybeSingle<{ role: ResponseRole }>();
    if (membership.error) throw membership.error;
    if (!membership.data) return;
    const [shared, proposals] = await Promise.all([
      client
        .from("response_incidents")
        .select("id,source_id,title,severity,deadline_at,guidance")
        .order("created_at", { ascending: false })
        .returns<ResponseIncident[]>(),
      client
        .from("response_fixes")
        .select("id,incident_id,proposal,status,outcome")
        .order("created_at")
        .returns<ResponseFix[]>(),
    ]);
    if (shared.error) throw shared.error;
    if (proposals.error) throw proposals.error;
    setIncidents(shared.data);
    setFixes(proposals.data);
    setRole(membership.data.role);
    if (membership.data.role === "administrator") {
      try {
        setDrafts(localDrafts());
      } catch {
        setError("Shared incidents loaded. This browser's local incident drafts couldn't be read.");
      }
    }
  }, [client]);

  async function perform(operation: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true);
    setError("");
    try {
      const result = await operation();
      if (result.error) throw result.error;
      await loadWorkspace();
    } catch (problem) {
      const message =
        typeof problem === "object" && problem !== null && "message" in problem
          ? String(problem.message)
          : "The request failed.";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void loadWorkspace()
      .catch(() =>
        setError(
          "Couldn't load the response workspace. Check the Supabase connection and database setup.",
        ),
      )
      .finally(() => setBusy(false));
  }, [loadWorkspace]);

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (client)
      void perform(() =>
        client.auth.signInWithPassword({
          email: String(form.get("email")),
          password: String(form.get("password")),
        }),
      );
  }

  function submitText(
    event: FormEvent<HTMLFormElement>,
    operation: (value: string) => PromiseLike<{ error: { message: string } | null }>,
  ) {
    event.preventDefault();
    const form = event.currentTarget;
    const value = String(new FormData(form).get("text") ?? "").trim();
    if (!value) return;
    void perform(async () => {
      const result = await operation(value);
      if (!result.error) form.reset();
      return result;
    });
  }

  const unpublished = drafts.filter(
    (draft) => !incidents.some((incident) => incident.source_id === draft.p_source_id),
  );

  return (
    <main className="min-h-screen bg-muted/40 px-6 py-10">
      <div className="mx-auto max-w-4xl space-y-5">
        <Link to="/events" className="text-sm font-medium text-brand hover:underline">
          Back to Data Sources
        </Link>
        <h1 className="text-3xl font-bold text-navy">Incident Response</h1>
        {!client ? (
          <p className="text-sm text-muted-foreground">
            Connect a standalone Supabase project to enable the shared response workspace.
          </p>
        ) : (
          <>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {signedIn ? (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void perform(() => client.auth.signOut())}
                >
                  Sign out
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void perform(async () => ({ error: null }))}
                >
                  Refresh
                </Button>
                {role && (
                  <span className="text-sm capitalize text-muted-foreground">
                    Signed in as {role}
                  </span>
                )}
                {!role && !busy && !error && (
                  <p className="text-sm">Your account needs an organization and a role.</p>
                )}
              </div>
            ) : (
              <form onSubmit={signIn} className="max-w-sm space-y-4 rounded-xl border bg-card p-5">
                <label className="grid gap-1 text-sm">
                  Email
                  <Input name="email" type="email" autoComplete="username" required />
                </label>
                <label className="grid gap-1 text-sm">
                  Password
                  <Input name="password" type="password" autoComplete="current-password" required />
                </label>
                <Button type="submit" disabled={busy}>
                  Sign in
                </Button>
              </form>
            )}
            {role === "administrator" && unpublished.length > 0 && (
              <section className="space-y-3 rounded-xl border bg-card p-5">
                <h2 className="font-semibold">Local incidents ready to share</h2>
                {unpublished.map((draft) => (
                  <div
                    key={draft.p_source_id}
                    className="flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <span>
                      {draft.p_title} · {draft.p_severity}
                    </span>
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void perform(() => client.rpc("publish_response_incident", draft))
                      }
                    >
                      Share with organization
                    </Button>
                  </div>
                ))}
              </section>
            )}
            {role && (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold">Shared incidents</h2>
                {!incidents.length && (
                  <p className="text-sm text-muted-foreground">
                    No incidents have been shared yet.
                  </p>
                )}
                {incidents.map((incident) => (
                  <article
                    key={incident.id}
                    className="space-y-3 rounded-xl border bg-card p-5 text-sm"
                  >
                    <h3 className="break-words text-base font-semibold">
                      {incident.title} · {incident.severity}
                    </h3>
                    <p>
                      Respond by{" "}
                      <time dateTime={incident.deadline_at}>
                        {new Date(incident.deadline_at).toLocaleString()}
                      </time>
                    </p>
                    <p className="whitespace-pre-wrap">{incident.guidance}</p>
                    {fixes
                      .filter((fix) => fix.incident_id === incident.id)
                      .map((fix) => (
                        <div key={fix.id} className="space-y-2 rounded-md border p-3">
                          <p className="font-medium capitalize">
                            {fix.outcome ? "Completed" : fix.status}
                          </p>
                          <p className="whitespace-pre-wrap break-words">{fix.proposal}</p>
                          {fix.outcome && (
                            <p className="whitespace-pre-wrap break-words">
                              Outcome · {fix.outcome}
                            </p>
                          )}
                          {role === "supervisor" && fix.status === "proposed" && (
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void perform(() =>
                                    client.rpc("review_response_fix", {
                                      p_fix_id: fix.id,
                                      p_approve: true,
                                    }),
                                  )
                                }
                              >
                                Approve
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                disabled={busy}
                                onClick={() =>
                                  void perform(() =>
                                    client.rpc("review_response_fix", {
                                      p_fix_id: fix.id,
                                      p_approve: false,
                                    }),
                                  )
                                }
                              >
                                Reject
                              </Button>
                            </div>
                          )}
                          {role === "administrator" &&
                            fix.status === "approved" &&
                            !fix.outcome && (
                              <form
                                className="space-y-2"
                                onSubmit={(event) =>
                                  submitText(event, (value) =>
                                    client.rpc("complete_response_fix", {
                                      p_fix_id: fix.id,
                                      p_outcome: value,
                                    }),
                                  )
                                }
                              >
                                <label className="grid gap-1">
                                  Outcome and recovery verification
                                  <Textarea name="text" maxLength={2000} required />
                                </label>
                                <Button type="submit" disabled={busy}>
                                  Record outcome
                                </Button>
                              </form>
                            )}
                        </div>
                      ))}
                    {role === "administrator" && (
                      <form
                        className="space-y-2"
                        onSubmit={(event) =>
                          submitText(event, (value) =>
                            client.rpc("propose_response_fix", {
                              p_incident_id: incident.id,
                              p_proposal: value,
                            }),
                          )
                        }
                      >
                        <label className="grid gap-1">
                          Proposed fix
                          <Textarea name="text" maxLength={2000} required />
                        </label>
                        <Button type="submit" disabled={busy}>
                          Request approval
                        </Button>
                      </form>
                    )}
                  </article>
                ))}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
