import { afterEach, describe, expect, it } from "vitest";
import { dataSources, platforms, readRegistry, saveAsset, type Asset } from "@/lib/asset-registry";

const database: Asset = {
  id: "database",
  name: "Warehouse database",
  platform: "PostgreSQL",
  priority: "Critical",
  sources: ["Database logs"],
  dependencies: [],
};
const inventory: Asset = {
  id: "inventory",
  name: "Warehouse inventory",
  platform: "Inventory Management System",
  priority: "Critical",
  sources: ["Application logs", "Backup logs"],
  dependencies: [database.id],
};

afterEach(() => window.localStorage.clear());

describe("Asset registry", () => {
  it("provides all platform and data source options", () => {
    expect(new Set(platforms.map(([name]) => name)).size).toBe(12);
    expect(new Set(dataSources.map(([name]) => name)).size).toBe(9);
  });

  it("restores saved assets and keeps dependencies linked when a target is renamed", () => {
    expect(readRegistry(localStorage)).toEqual([]);
    saveAsset(localStorage, database);
    saveAsset(localStorage, inventory);
    const renamed = { ...database, name: "Production warehouse database" };
    saveAsset(localStorage, renamed);
    expect(readRegistry(localStorage)).toEqual([renamed, inventory]);
  });

  it("rejects missing, duplicate and self-referencing dependencies without changing stored assets", () => {
    saveAsset(localStorage, database);
    expect(() => saveAsset(localStorage, { ...inventory, dependencies: ["missing"] })).toThrow(
      "registered asset",
    );
    expect(() =>
      saveAsset(localStorage, { ...inventory, dependencies: [database.id, database.id] }),
    ).toThrow("only be linked once");
    expect(() => saveAsset(localStorage, { ...inventory, dependencies: [inventory.id] })).toThrow(
      "cannot depend on itself",
    );
    expect(readRegistry(localStorage)).toEqual([database]);
  });
});
