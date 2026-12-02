import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ZodError } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  dataSources,
  platformCatalog,
  platforms,
  priorities,
  readRegistry,
  saveAsset,
  type Asset,
} from "@/lib/asset-registry";

export const Route = createFileRoute("/assets")({
  head: () => ({ meta: [{ title: "Asset Registry — TrackBeforeHack" }] }),
  component: AssetRegistry,
});

const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function AssetRegistry() {
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [editing, setEditing] = useState<Asset | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean }>();

  useEffect(() => {
    try {
      setAssets(readRegistry(window.localStorage));
    } catch {
      setFeedback({ message: "The saved registry couldn't be read in this browser.", error: true });
    }
  }, []);

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const id =
        editing?.id ??
        Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
          part.toString(16).padStart(8, "0"),
        ).join("");
      const updated = saveAsset(window.localStorage, {
        id,
        name: form.get("name"),
        platform: form.get("platform"),
        priority: form.get("priority"),
        sources: form.getAll("sources"),
        dependencies: form.getAll("dependencies"),
      });
      setAssets(updated);
      setEditing(null);
      setFormVersion((version) => version + 1);
      setFeedback({ message: "Asset saved.", error: false });
    } catch (error) {
      const message = error instanceof ZodError ? error.issues[0]?.message : undefined;
      setFeedback({
        message: message ?? "The asset couldn't be saved in this browser.",
        error: true,
      });
    }
  }

  const namesById = new Map(assets?.map(({ id, name }) => [id, name]));

  return (
    <main className="min-h-screen bg-muted/40 px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <Link to="/dashboard" className="text-sm font-medium text-brand hover:underline">
          Back to dashboard
        </Link>
        <h1 className="mt-3 text-3xl font-bold text-navy">Asset Registry</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Register a system, record the data it generates, and link the systems it depends on.
          Records are saved in this browser.
        </p>

        {feedback && (
          <p
            role={feedback.error ? "alert" : "status"}
            className={`mt-4 text-sm ${feedback.error ? "text-destructive" : "text-brand"}`}
          >
            {feedback.message}
          </p>
        )}

        {assets !== null && (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
            <AssetForm
              key={formVersion}
              editing={editing}
              assets={assets}
              onSave={handleSave}
              onCancel={() => {
                setEditing(null);
                setFormVersion((version) => version + 1);
                setFeedback(undefined);
              }}
            />

            <section
              aria-labelledby="registered-assets"
              className="min-w-0 rounded-xl border bg-card p-5 sm:p-6"
            >
              <h2 id="registered-assets" className="text-lg font-semibold text-navy">
                Registered assets ({assets.length})
              </h2>
              {assets.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Add your first asset to start linking dependencies.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {assets.map((asset) => (
                    <li key={asset.id} className="rounded-lg border p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="break-words font-semibold text-navy">{asset.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {asset.platform} · {asset.priority}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Edit ${asset.name}`}
                          onClick={() => {
                            setEditing(asset);
                            setFormVersion((version) => version + 1);
                            setFeedback(undefined);
                            document
                              .getElementById("asset-form")
                              ?.scrollIntoView({ block: "nearest" });
                          }}
                        >
                          Edit
                        </Button>
                      </div>
                      <dl className="mt-3 space-y-2 text-sm">
                        <div>
                          <dt className="font-medium">Data sources</dt>
                          <dd className="text-muted-foreground">
                            {asset.sources.join(", ") || "None selected"}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-medium">Depends on</dt>
                          <dd className="break-words text-muted-foreground">
                            {asset.dependencies.map((id) => namesById.get(id)).join(", ") ||
                              "None linked"}
                          </dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

function AssetForm({
  editing,
  assets,
  onSave,
  onCancel,
}: {
  editing: Asset | null;
  assets: Asset[];
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const [platform, setPlatform] = useState(editing?.platform ?? "");
  const [priority, setPriority] = useState<Asset["priority"]>(editing?.priority ?? "Medium");
  const selectedPlatform = platforms.find(([name]) => name === platform);
  const dependencyOptions = assets.filter((asset) => asset.id !== editing?.id);

  return (
    <form
      id="asset-form"
      onSubmit={onSave}
      className="min-w-0 space-y-5 rounded-xl border bg-card p-5 sm:p-6"
    >
      <h2 className="text-lg font-semibold text-navy">
        {editing ? "Edit asset" : "Register an asset"}
      </h2>
      <label className="grid gap-2 text-sm font-medium">
        Asset name
        <Input
          name="name"
          required
          maxLength={120}
          defaultValue={editing?.name}
          placeholder="e.g. Warehouse database"
        />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Platform
        <select
          name="platform"
          required
          value={platform}
          className={selectClass}
          onChange={(event) => {
            const selection = platforms.find(([name]) => name === event.currentTarget.value);
            setPlatform(selection?.[0] ?? "");
            setPriority(selection?.[2] ?? "Medium");
          }}
        >
          <option value="">Select a platform</option>
          {platformCatalog.map(({ category, platforms }) => (
            <optgroup key={category} label={category}>
              {platforms.map(([name]) => (
                <option key={name}>{name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {selectedPlatform && <p className="text-sm text-muted-foreground">{selectedPlatform[1]}</p>}
      <label className="grid gap-2 text-sm font-medium">
        Priority
        <select
          className={selectClass}
          name="priority"
          value={priority}
          onChange={(event) => {
            const value = priorities.find((priority) => priority === event.currentTarget.value);
            if (value) setPriority(value);
          }}
        >
          {priorities.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-medium">Data sources</legend>
        {dataSources.map(([name, description]) => (
          <label key={name} className="flex items-start gap-2 text-sm">
            <input
              className="mt-0.5 size-4 shrink-0 accent-brand"
              type="checkbox"
              name="sources"
              value={name}
              defaultChecked={editing?.sources.includes(name)}
            />
            <span>
              {name}
              <span className="block text-xs text-muted-foreground">{description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-medium">Depends on</legend>
        {dependencyOptions.length === 0 && (
          <p className="text-sm text-muted-foreground">Register another asset to link it here.</p>
        )}
        {dependencyOptions.map((asset) => (
          <label key={asset.id} className="flex items-start gap-2 text-sm">
            <input
              className="mt-0.5 size-4 shrink-0 accent-brand"
              type="checkbox"
              name="dependencies"
              value={asset.id}
              defaultChecked={editing?.dependencies.includes(asset.id)}
            />
            <span className="min-w-0 break-words">
              {asset.name} <span className="text-muted-foreground">({asset.platform})</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <Button type="submit">Save asset</Button>
        {editing && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
