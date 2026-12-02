// Server-only Wazuh client: manager REST API (agents/health) + indexer (alerts).
export type AgentRow = { name: string; status: string; os: string };
export type AlertRow = { id: string; time: string; level: number; description: string; agent: string; groups: string[] };
export type DashboardData = {
  source: "wazuh" | "demo";
  error?: string;
  agents: { active: number; disconnected: number; pending: number; neverConnected: number; total: number };
  agentList: AgentRow[];
  alerts: AlertRow[];
  hourly: { t: string; alerts: number; high: number }[];
  syncedAt: string;
};

function basic(user: string, pass: string) {
  return "Basic " + btoa(`${user}:${pass}`);
}

async function ok(res: Response, what: string) {
  if (!res.ok) {
    const body = await res.text();
    console.error(`Wazuh ${what} failed [${res.status}]: ${body}`);
    throw new Error(`${what} failed (${res.status})`);
  }
  return res.json();
}

export function wazuhConfigured() {
  const e = process.env;
  return Boolean(e["WAZUH_API_URL"] && e["WAZUH_API_USER"] && e["WAZUH_API_PASSWORD"] && e["WAZUH_INDEXER_URL"] && e["WAZUH_INDEXER_USER"] && e["WAZUH_INDEXER_PASSWORD"]);
}

export async function fetchWazuhDashboard(): Promise<DashboardData> {
  const e = process.env;
  const api = e["WAZUH_API_URL"]!.replace(/\/$/, "");
  const idx = e["WAZUH_INDEXER_URL"]!.replace(/\/$/, "");

  const auth = await ok(
    await fetch(`${api}/security/user/authenticate`, { method: "POST", headers: { Authorization: basic(e["WAZUH_API_USER"]!, e["WAZUH_API_PASSWORD"]!) } }),
    "Wazuh API sign-in",
  );
  const token: string = auth?.data?.token;
  const h = { Authorization: `Bearer ${token}` };

  const [summary, agents, search] = await Promise.all([
    fetch(`${api}/agents/summary/status`, { headers: h }).then((r) => ok(r, "Agent summary")),
    fetch(`${api}/agents?limit=20&select=name,status,os.name&sort=-status`, { headers: h }).then((r) => ok(r, "Agent list")),
    fetch(`${idx}/wazuh-alerts-*/_search`, {
      method: "POST",
      headers: { Authorization: basic(e["WAZUH_INDEXER_USER"]!, e["WAZUH_INDEXER_PASSWORD"]!), "Content-Type": "application/json" },
      body: JSON.stringify({
        size: 25,
        sort: [{ timestamp: { order: "desc" } }],
        query: { range: { timestamp: { gte: "now-24h" } } },
        _source: ["timestamp", "rule.level", "rule.description", "rule.groups", "agent.name"],
        aggs: {
          hourly: {
            date_histogram: { field: "timestamp", fixed_interval: "1h", min_doc_count: 0, extended_bounds: { min: "now-24h", max: "now" } },
            aggs: { high: { filter: { range: { "rule.level": { gte: 10 } } } } },
          },
        },
      }),
    }).then((r) => ok(r, "Alert search")),
  ]);

  const c = summary?.data?.connection ?? {};
  type Hit = { _id: string; _source: { timestamp?: string; rule?: { level?: number; description?: string; groups?: string[] }; agent?: { name?: string } } };
  type Bucket = { key: number; doc_count: number; high?: { doc_count: number } };
  return {
    source: "wazuh",
    agents: { active: c.active ?? 0, disconnected: c.disconnected ?? 0, pending: c.pending ?? 0, neverConnected: c.never_connected ?? 0, total: c.total ?? 0 },
    agentList: ((agents?.data?.affected_items ?? []) as { name: string; status: string; os?: { name?: string } }[]).map((a) => ({ name: a.name, status: a.status, os: a.os?.name ?? "—" })),
    alerts: ((search?.hits?.hits ?? []) as Hit[]).map((x) => ({
      id: x._id,
      time: x._source.timestamp ?? "",
      level: x._source.rule?.level ?? 0,
      description: x._source.rule?.description ?? "Unknown rule",
      agent: x._source.agent?.name ?? "—",
      groups: x._source.rule?.groups ?? [],
    })),
    hourly: ((search?.aggregations?.hourly?.buckets ?? []) as Bucket[]).map((b) => ({
      t: new Date(b.key).toISOString().slice(11, 16),
      alerts: b.doc_count,
      high: b.high?.doc_count ?? 0,
    })),
    syncedAt: new Date().toISOString(),
  };
}
