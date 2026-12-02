import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Bot, Eye, GitBranch, Lock, ShieldCheck, Server, Siren } from "lucide-react";
import { SiteHeader } from "@/components/tbh/SiteHeader";
import { Logo } from "@/components/tbh/Logo";
import { BusinessOnboarding } from "@/components/tbh/BusinessOnboarding";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TrackBeforeHack — Detect Early. Act Intelligently." },
      { name: "description", content: "Free, open-source security and infrastructure monitoring with AI-assisted incident response for small and medium businesses." },
      { property: "og:title", content: "TrackBeforeHack — Detect Early. Act Intelligently." },
      { property: "og:description", content: "Free, open-source security and infrastructure monitoring for SMBs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { icon: Eye, title: "Visibility", text: "One view of every server, cloud account, database and business app — with a centralized event and log explorer." },
  { icon: ShieldCheck, title: "Security", text: "Threat detection, vulnerability tracking and file-integrity monitoring powered by Wazuh data." },
  { icon: Activity, title: "Reliability", text: "CPU, memory, disk and availability trends with warnings before problems become outages." },
  { icon: GitBranch, title: "Dependency map", text: "See which departments and business processes an incident could affect." },
  { icon: Siren, title: "Incident response", text: "Investigate incidents with evidence, timelines and approval-based remediation." },
  { icon: Lock, title: "Role-based access", text: "Separate views for employees, IT administrators and supervisors." },
];

const agents = [
  { name: "Monitoring agent", text: "Watches health and telemetry across all connected platforms." },
  { name: "Security analyst agent", text: "Correlates Wazuh alerts and classifies suspected compromise." },
  { name: "Impact agent", text: "Maps incidents to affected departments and operations." },
  { name: "Response agent", text: "Drafts remediation steps that wait for administrator approval." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background font-sans">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-6 pb-20 pt-20 md:pt-28">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand">Open-source security platform</p>
          <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-navy md:text-5xl">
            Detect Early. Act Intelligently. Protect Your Business.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            TrackBeforeHack gives small and medium businesses with limited IT staff unified security, infrastructure visibility and intelligent incident response — free to deploy.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#onboarding" className="rounded-lg bg-cta px-6 py-3 font-medium text-cta-foreground hover:brightness-95">Get started</a>
            <Link to="/dashboard" className="rounded-lg border px-6 py-3 font-medium text-foreground hover:bg-accent">View live demo</Link>
            <a href="#features" className="px-2 py-3 font-medium text-brand hover:underline">Documentation →</a>
          </div>
        </div>
        <div className="mt-14 grid gap-4 sm:grid-cols-4">
          {[["12", "Platform integrations"], ["4", "Collaborating AI agents"], ["24/7", "Continuous monitoring"], ["$0", "License cost"]].map(([v, l]) => (
            <div key={l} className="rounded-xl border p-5">
              <div className="text-3xl font-bold text-navy">{v}</div>
              <div className="mt-1 text-sm text-muted-foreground">{l}</div>
            </div>
          ))}
        </div>
      </section>

      <BusinessOnboarding />

      <section className="border-b bg-muted/50 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-2xl font-bold text-navy md:text-3xl">The problem for smaller businesses</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {["Few or no dedicated security staff to watch alerts around the clock.", "Tools scattered across cloud, servers and business apps with no single view.", "Incidents found late, after customers or operations are already affected."].map((t) => (
              <p key={t} className="rounded-xl border bg-card p-6 text-card-foreground">{t}</p>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <h2 className="text-2xl font-bold text-navy md:text-3xl">One platform for visibility, security and reliability</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border p-6">
              <f.icon className="h-6 w-6 text-brand" />
              <h3 className="mt-4 font-semibold text-navy">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-navy py-20 text-background">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex items-center gap-3"><Bot className="h-7 w-7 text-cta" /><h2 className="text-2xl font-bold md:text-3xl">Four collaborative AI agents</h2></div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {agents.map((a, i) => (
              <div key={a.name} className="rounded-xl border border-background/20 p-6">
                <div className="text-sm text-cta">Agent {i + 1}</div>
                <h3 className="mt-2 font-semibold">{a.name}</h3>
                <p className="mt-2 text-sm opacity-80">{a.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-20 md:grid-cols-2">
        <div>
          <Server className="h-7 w-7 text-brand" />
          <h2 className="mt-4 text-2xl font-bold text-navy md:text-3xl">Built on Wazuh. Free and open source.</h2>
          <p className="mt-4 text-muted-foreground">Connect your existing Wazuh manager for endpoint security data, then add AWS, PostgreSQL, Windows and Ubuntu servers, Microsoft 365, firewalls and your business apps. Self-host it at no license cost.</p>
        </div>
        <div className="rounded-xl border bg-muted/50 p-6 font-mono text-sm text-foreground">
          <div className="text-muted-foreground"># deploy in minutes</div>
          <div>git clone github.com/trackbeforehack/tbh</div>
          <div>docker compose up -d</div>
        </div>
      </section>

      <footer className="border-t py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-sm text-muted-foreground">
          <Logo />
          <span>© 2026 TrackBeforeHack · Open-source under Apache 2.0</span>
        </div>
      </footer>
    </div>
  );
}
