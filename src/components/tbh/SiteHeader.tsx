import { Link } from "@tanstack/react-router";
import { ChevronDown, Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "./Logo";

const nav: { label: string; items?: string[]; highlight?: boolean; to?: "/dashboard" }[] = [
  { label: "Platform", highlight: true, items: ["Visibility", "Security", "Reliability", "Dependency map", "AI agents"] },
  { label: "Cloud", highlight: true, to: "/dashboard" },
  { label: "CTI" },
  { label: "Services", items: ["Onboarding", "Incident response", "Training"] },
  { label: "Partners", items: ["Become a partner", "Find a partner"] },
  { label: "Company", items: ["About", "Careers", "Contact"] },
  { label: "Community", items: ["Documentation", "GitHub", "Forum"] },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-t-4 border-navy bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6">
        <Link to="/" aria-label="TrackBeforeHack home"><Logo /></Link>
        <nav className="hidden items-center gap-7 lg:flex">
          {nav.map((n) => (
            <div key={n.label} className="group relative">
              {n.to ? (
                <Link to={n.to} className={`text-[15px] ${n.highlight ? "text-brand" : "text-foreground"} hover:text-brand`}>{n.label}</Link>
              ) : (
                <button className={`flex items-center gap-1 text-[15px] ${n.highlight ? "text-brand" : "text-foreground"} hover:text-brand`}>
                  {n.label}{n.items && <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              )}
              {n.items && (
                <div className="invisible absolute left-0 top-full z-50 mt-3 w-52 rounded-lg border bg-popover p-2 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  {n.items.map((i) => (
                    <a key={i} href={i === "Onboarding" ? "#onboarding" : "#features"} className="block rounded-md px-3 py-2 text-sm text-popover-foreground hover:bg-accent">{i}</a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="hidden rounded-lg bg-cta px-6 py-3 text-[15px] font-medium text-cta-foreground shadow-sm transition hover:brightness-95 sm:inline-flex">
            Install TrackBeforeHack
          </Link>
          <button className="lg:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
      {open && (
        <div className="border-t bg-background px-6 py-4 lg:hidden">
          {nav.map((n) => (
            <a key={n.label} href="#features" className="block py-2 text-foreground">{n.label}</a>
          ))}
          <a href="#onboarding" onClick={() => setOpen(false)} className="block py-2 text-foreground">Onboarding</a>
          <Link to="/dashboard" className="mt-3 block rounded-lg bg-cta px-4 py-3 text-center font-medium text-cta-foreground">Install TrackBeforeHack</Link>
        </div>
      )}
    </header>
  );
}
