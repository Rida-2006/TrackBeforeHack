import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, AlertTriangle, Bell, Eye, GitBranch, LayoutDashboard, Menu, Plug, Server, ShieldCheck, Siren } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Logo } from "@/components/tbh/Logo";
import { dashboardQuery } from "@/lib/wazuh.functions";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — TrackBeforeHack" },
      { name: "description", content: "Infrastructure health, security alerts and incidents at a glance." },
      { property: "og:title", content: "Dashboard — TrackBeforeHack" },
      { property: "og:description", content: "Infrastructure health, security alerts and incidents at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery),
  errorComponent: () => <div className="p-10 text-center text-muted-foreground">The dashboard could not load. Please refresh.</div>,
  notFoundComponent: () => <div className="p-10 text-center">Not found</div>,
  component: Dashboard,
});

const sideNav = [
  { icon: LayoutDashboard, label: "Overview" }, { icon: Eye, label: "Visibility" }, { icon: ShieldCheck, label: "Security" },
  { icon: Activity, label: "Reliability" }, { icon: GitBranch, label: "Dependency map" }, { icon: Plug, label: "Integrations" },
];
const dot: Record<string, string> = { active: "bg-success", pending: "bg-warning", disconnected: "bg-destructive", never_connected: "bg-muted-foreground" };
const sevLabel = (l: number) => (l >= 12 ? "Critical" : l >= 10 ? "High" : l >= 7 ? "Medium" : "Low");
const sevClass = (l: number) => (l >= 10 ? "text-destructive" : l >= 7 ? "text-warning" : "text-muted-foreground");
const classify = (l: number) => (l >= 12 ? "Suspected compromise" : l >= 10 ? "Suspicious activity" : "Needs review");

function Dashboard() {
  const [collapsed, setCollapsed] = useState(false);
  const [active, setActive] = useState("Overview");
  const { data } = useSuspenseQuery(dashboardQuery);
  const a = data.agents;
  const health = a.total ? Math.round((a.active / a.total) * 100) : 0;
  const high = data.alerts.filter((x) => x.level >= 10);
  const risk = Math.min(100, high.length * 8 + a.disconnected * 5);
  const synced = new Date(data.syncedAt).toLocaleTimeString();
  return (
    <div className="flex min-h-screen bg-muted/40 font-sans">
      <aside className={`${collapsed ? "w-16" : "w-60"} hidden shrink-0 flex-col border-r bg-background transition-all md:flex`}>
        <div className="flex h-16 items-center border-b px-4"><Link to="/">{collapsed ? <span className="font-bold text-brand">TBH</span> : <Logo className="scale-90" />}</Link></div>
        <nav className="flex-1 space-y-1 p-2">
          {sideNav.map((n) => (
            <button key={n.label} onClick={() => setActive(n.label)} className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm ${active === n.label ? "bg-accent font-medium text-brand" : "text-muted-foreground hover:bg-accent"}`}>
              <n.icon className="h-4 w-4 shrink-0" />{!collapsed && n.label}
            </button>
          ))}
          <Link to="/assets" aria-label="Asset Registry" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent">
            <Server className="h-4 w-4 shrink-0" />{!collapsed && "Asset Registry"}
          </Link>
          <Link to="/events" aria-label="Data Sources" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent">
            <Activity className="h-4 w-4 shrink-0" />{!collapsed && "Data Sources"}
          </Link>
          <Link to="/events" hash="incidents" aria-label="Incidents" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent">
            <Siren className="h-4 w-4 shrink-0" />{!collapsed && "Incidents"}
          </Link>
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between border-b bg-background px-6">
          <div className="flex items-center gap-3">
            <button aria-label="Toggle sidebar" onClick={() => setCollapsed(!collapsed)}><Menu className="h-5 w-5 text-muted-foreground" /></button>
            <h1 className="font-semibold text-navy">{active}</h1>
            {data.source === "wazuh" ? (
              <span className="rounded bg-success/15 px-2 py-0.5 text-xs text-success">Live · Wazuh</span>
            ) : (
              <span className="rounded bg-accent px-2 py-0.5 text-xs text-muted-foreground">Sample data</span>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground"><span className="hidden sm:inline">Last sync {synced}</span><Bell className="h-5 w-5" /></div>
        </header>
        <main className="space-y-6 p-6">
          <Link to="/assets" className="inline-flex text-sm font-medium text-brand hover:underline md:hidden">Asset Registry</Link>
          <Link to="/events" className="inline-flex text-sm font-medium text-brand hover:underline md:hidden">Data Sources</Link>
          <Link to="/events" hash="incidents" className="inline-flex text-sm font-medium text-brand hover:underline md:hidden">Incidents</Link>
          {data.error && (
            <div role="alert" className="rounded-xl border border-destructive/50 bg-background p-4 text-sm text-destructive">Couldn't reach Wazuh ({data.error}). Showing sample data until the connection works.</div>
          )}
          <div className="rounded-xl border border-warning/50 bg-background p-4 text-sm">
            <AlertTriangle className="mr-2 inline h-4 w-4 text-warning" />
            <strong className="text-navy">Needs your attention:</strong>{" "}
            <span className="text-muted-foreground">{high.length} high-severity alerts in the last 24h, {a.disconnected + a.neverConnected} agents not reporting. Agents that aren't reporting can't raise alerts — silence is not proof of safety.</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[["Agent health", `${health}% (${a.active}/${a.total})`, health >= 90 ? "text-success" : "text-warning"], ["Business risk score", `${risk} / 100`, risk > 60 ? "text-destructive" : "text-warning"], ["Open incidents", String(high.length), high.length ? "text-destructive" : "text-success"], ["Alerts (24h)", String(data.hourly.reduce((n, h) => n + h.alerts, 0)), "text-navy"]].map(([l, v, c]) => (
              <div key={l} className="rounded-xl border bg-background p-5"><div className="text-sm text-muted-foreground">{l}</div><div className={`mt-2 text-2xl font-bold ${c}`}>{v}</div></div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border bg-background p-5 lg:col-span-2">
              <h2 className="font-semibold text-navy">Security alerts per hour (24h)</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.hourly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="t" fontSize={11} stroke="var(--muted-foreground)" />
                    <YAxis fontSize={11} stroke="var(--muted-foreground)" />
                    <Tooltip />
                    <Area type="monotone" dataKey="alerts" name="All alerts" stroke="var(--brand)" fill="var(--brand)" fillOpacity={0.15} />
                    <Area type="monotone" dataKey="high" name="High severity" stroke="var(--destructive)" fill="var(--destructive)" fillOpacity={0.1} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rounded-xl border bg-background p-5">
              <h2 className="font-semibold text-navy">Agents</h2>
              <ul className="mt-4 space-y-3">
                {data.agentList.length === 0 && <li className="text-sm text-muted-foreground">No agents registered yet.</li>}
                {data.agentList.map((g) => (
                  <li key={g.name} className="flex items-center justify-between gap-2 text-sm"><span className="min-w-0 truncate text-foreground">{g.name}</span><span className="flex shrink-0 items-center gap-2 text-muted-foreground"><span className={`h-2 w-2 rounded-full ${dot[g.status] ?? "bg-muted-foreground"}`} />{g.status.replace("_", " ")}</span></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border bg-background">
            <h2 className="p-5 font-semibold text-navy">Recent alerts</h2>
            <table className="w-full text-sm">
              <thead className="border-y bg-muted/50 text-left text-muted-foreground"><tr>{["Time", "Rule", "Severity", "Classification", "Agent"].map((h) => <th key={h} className="px-5 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {data.alerts.length === 0 && <tr><td colSpan={5} className="px-5 py-6 text-center text-muted-foreground">No alerts in the last 24 hours. Check that all agents are reporting.</td></tr>}
                {data.alerts.map((i) => (
                  <tr key={i.id} className="border-b last:border-0">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-brand">{new Date(i.time).toLocaleString()}</td><td className="px-5 py-3 text-foreground">{i.description}</td>
                    <td className="px-5 py-3"><span className={sevClass(i.level)}>{sevLabel(i.level)} ({i.level})</span></td>
                    <td className="px-5 py-3 text-muted-foreground">{i.level >= 7 ? classify(i.level) : "Informational"}</td><td className="px-5 py-3 text-muted-foreground">{i.agent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
}
