import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { z } from "zod";

const assetTypes = [
  "Employee devices",
  "Servers and virtual machines",
  "Cloud accounts",
  "Databases",
  "Network equipment",
  "Business applications",
] as const;
const priorities = ["Security alerts", "Availability", "System performance"] as const;
const storageKey = "trackbeforehack.business-profile";
const profileSchema = z.object({
  company: z.string().trim().min(1, "Enter your company name.").max(120),
  industry: z.string().trim().max(120),
  employees: z.string().trim().max(30),
  departments: z
    .array(z.string().trim().min(1).max(100))
    .min(1, "Enter at least one department.")
    .max(30),
  assets: z.array(z.enum(assetTypes)).min(1, "Select at least one type of infrastructure."),
  priorities: z.array(z.enum(priorities)),
  notes: z.string().trim().max(1000),
});
type Profile = z.infer<typeof profileSchema>;

export function BusinessOnboarding() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [editing, setEditing] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (!stored) return;
      const result = profileSchema.safeParse(JSON.parse(stored));
      if (result.success) {
        setProfile(result.data);
        setEditing(false);
      }
    } catch {
      // Keep onboarding usable when the saved profile cannot be read.
    }
  }, []);

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const departments = String(data.get("departments") ?? "")
      .split(/[\n,]/)
      .map((name) => name.trim())
      .filter(Boolean);
    const result = profileSchema.safeParse({
      company: data.get("company"),
      industry: data.get("industry"),
      employees: data.get("employees"),
      departments: [...new Map(departments.map((name) => [name.toLowerCase(), name])).values()],
      assets: data.getAll("assets"),
      priorities: data.getAll("priorities"),
      notes: data.get("notes"),
    });

    if (!result.success) {
      const issue = result.error.issues[0];
      setError(
        issue?.path[0] === "departments" && issue.code === "too_big"
          ? "Enter up to 30 departments, with up to 100 characters per name."
          : (issue?.message ?? "Check your business profile and try again."),
      );
      return;
    }

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(result.data));
    } catch {
      setError(
        "This browser couldn't save the profile. Check your browser storage settings and try again.",
      );
      return;
    }

    setProfile(result.data);
    setEditing(false);
    setError("");
  }

  return (
    <section
      id="onboarding"
      aria-labelledby="onboarding-title"
      className="scroll-mt-24 border-y bg-muted/50 px-6 py-16"
    >
      <div className="mx-auto max-w-3xl">
        <h2 id="onboarding-title" className="text-3xl font-bold text-navy">
          Business onboarding
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Tell us what your business needs to monitor. Your prototype profile is saved in this
          browser.
        </p>

        {editing ? (
          <form
            onSubmit={saveProfile}
            className="mt-6 space-y-8 rounded-xl border bg-card p-5 sm:p-8"
          >
            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-3 font-semibold text-navy">Company details</legend>
              <label className="grid gap-2 text-sm font-medium sm:col-span-2">
                Company name
                <Input name="company" required maxLength={120} defaultValue={profile?.company} />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Industry (optional)
                <Input name="industry" maxLength={120} defaultValue={profile?.industry} />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Employee count (optional)
                <Input
                  name="employees"
                  maxLength={30}
                  defaultValue={profile?.employees}
                  placeholder="e.g. 25 or 11–50"
                />
              </label>
            </fieldset>

            <label className="grid gap-2">
              <span className="font-semibold text-navy">Departments</span>
              <span className="text-sm text-muted-foreground">
                Enter department names separated by commas or line breaks.
              </span>
              <Textarea
                name="departments"
                required
                rows={3}
                maxLength={3030}
                defaultValue={profile?.departments.join("\n")}
                placeholder="IT, Operations, Finance"
              />
            </label>

            <fieldset>
              <legend className="mb-2 font-semibold text-navy">Infrastructure requirements</legend>
              <p className="mb-3 text-sm text-muted-foreground">
                Select at least one type of infrastructure to monitor.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {assetTypes.map((asset) => (
                  <label key={asset} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="assets"
                      value={asset}
                      defaultChecked={profile?.assets.includes(asset)}
                      className="size-4 accent-brand"
                    />
                    {asset}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 font-semibold text-navy">
                Monitoring priorities (optional)
              </legend>
              <div className="flex flex-wrap gap-4">
                {priorities.map((priority) => (
                  <label key={priority} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="priorities"
                      value={priority}
                      defaultChecked={profile?.priorities.includes(priority)}
                      className="size-4 accent-brand"
                    />
                    {priority}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="grid gap-2 text-sm font-medium">
              Additional requirements (optional)
              <Textarea
                name="notes"
                rows={3}
                maxLength={1000}
                defaultValue={profile?.notes}
                placeholder="e.g. Monitor Windows devices and AWS workloads"
              />
            </label>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <Button type="submit">Save business profile</Button>
              {profile && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditing(false);
                    setError("");
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        ) : (
          profile && (
            <div className="mt-6 rounded-xl border bg-card p-5 sm:p-8">
              <p role="status" className="text-sm font-medium text-brand">
                Business profile saved
              </p>
              <h3 className="mt-2 break-words text-xl font-semibold text-navy">
                {profile.company}
              </h3>
              <dl className="mt-4 space-y-3 text-sm">
                {[
                  ["Industry", profile.industry],
                  ["Employees", profile.employees],
                  ["Departments", profile.departments.join(", ")],
                  ["Infrastructure", profile.assets.join(", ")],
                  ["Monitoring priorities", profile.priorities.join(", ")],
                  ["Additional requirements", profile.notes],
                ].map(
                  ([label, value]) =>
                    value && (
                      <div key={label}>
                        <dt className="font-medium">{label}</dt>
                        <dd className="whitespace-pre-wrap break-words text-muted-foreground">
                          {value}
                        </dd>
                      </div>
                    ),
                )}
              </dl>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => setEditing(true)}>
                  Edit profile
                </Button>
                <Button asChild>
                  <Link to="/dashboard">Open dashboard</Link>
                </Button>
              </div>
            </div>
          )
        )}
      </div>
    </section>
  );
}
