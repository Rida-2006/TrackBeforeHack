import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { demoDashboard } from "./demo-data";

export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const { wazuhConfigured, fetchWazuhDashboard } = await import("./wazuh.server");
  if (!wazuhConfigured()) return demoDashboard();
  try {
    return await fetchWazuhDashboard();
  } catch (err) {
    console.error("Wazuh fetch failed", err);
    return demoDashboard(err instanceof Error ? err.message : "Could not reach Wazuh");
  }
});

export const dashboardQuery = queryOptions({
  queryKey: ["dashboard"],
  queryFn: () =>
    import.meta.env.VITE_GITHUB_PAGES === "true" ? demoDashboard() : getDashboard(),
  refetchInterval: 60_000,
});
