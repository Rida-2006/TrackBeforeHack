import { z } from "zod";

export const priorities = ["Medium", "High", "Critical"] as const;
type Priority = (typeof priorities)[number];

export const platformCatalog = [
  {
    category: "Business applications",
    platforms: [
      ["HRMS", "Employee records, attendance and leave management", "Medium"],
      ["CRM", "Customer information and sales management", "High"],
      ["Inventory Management System", "Stock levels, warehouse and product tracking", "Critical"],
      ["Finance & Accounting System", "Invoices, payments and financial records", "Critical"],
      ["Internal Employee Portal", "Internal documents, resources and requests", "Medium"],
    ],
  },
  {
    category: "Backend infrastructure",
    platforms: [
      ["AWS", "Cloud infrastructure and application hosting", "Critical"],
      ["PostgreSQL", "Application databases and business records", "Critical"],
      ["Windows Server", "Employee authentication and internal services", "High"],
      ["Ubuntu Server", "Application hosting and backend services", "Critical"],
    ],
  },
  {
    category: "Security and IT operations",
    platforms: [
      ["Microsoft 365", "Employee email, accounts and permissions", "High"],
      ["Network Firewall", "Network traffic, access control and security", "Critical"],
      ["Endpoint Management", "Monitoring and maintaining employee devices", "High"],
    ],
  },
] as const satisfies ReadonlyArray<{
  category: string;
  platforms: ReadonlyArray<readonly [string, string, Priority]>;
}>;

type Platform = (typeof platformCatalog)[number]["platforms"][number];
export const platforms = platformCatalog.flatMap<Platform>(({ platforms }) => [...platforms]);

export const dataSources = [
  ["Application logs", "Errors, exceptions and failed requests"],
  ["Database logs", "Failed connections, slow queries and storage usage"],
  ["Authentication logs", "Successful and failed logins"],
  ["Network logs", "Incoming and outgoing traffic"],
  ["System metrics", "CPU, RAM, disk and network utilization"],
  ["Cloud audit logs", "Resource and configuration changes"],
  ["Security logs", "Suspicious activity and security alerts"],
  ["Access logs", "User activity and permissions"],
  ["Backup logs", "Successful and failed backups"],
] as const;

const assetSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Enter an asset name.").max(120),
  platform: z.enum(platforms.map(([name]) => name)),
  priority: z.enum(priorities),
  sources: z.array(z.enum(dataSources.map(([name]) => name))),
  dependencies: z.array(z.string()),
});

export type Asset = z.infer<typeof assetSchema>;
const registryKey = "trackbeforehack.asset-registry";
const registrySchema = z.array(assetSchema).superRefine((assets, context) => {
  const ids = new Set(assets.map(({ id }) => id));
  if (ids.size !== assets.length) {
    context.addIssue({ code: "custom", message: "Asset IDs must be unique." });
  }
  for (const asset of assets) {
    if (asset.dependencies.includes(asset.id)) {
      context.addIssue({ code: "custom", message: "An asset cannot depend on itself." });
    }
    if (new Set(asset.dependencies).size !== asset.dependencies.length) {
      context.addIssue({ code: "custom", message: "Each dependency can only be linked once." });
    }
    if (asset.dependencies.some((id) => !ids.has(id))) {
      context.addIssue({ code: "custom", message: "Each dependency must be a registered asset." });
    }
  }
});

export function readRegistry(storage: Storage): Asset[] {
  const saved = storage.getItem(registryKey);
  return saved === null ? [] : registrySchema.parse(JSON.parse(saved));
}

export function saveAsset(storage: Storage, draft: unknown): Asset[] {
  const asset = assetSchema.parse(draft);
  const current = readRegistry(storage);
  const next = current.some(({ id }) => id === asset.id)
    ? current.map((entry) => (entry.id === asset.id ? asset : entry))
    : [...current, asset];
  const validated = registrySchema.parse(next);
  storage.setItem(registryKey, JSON.stringify(validated));
  return validated;
}
