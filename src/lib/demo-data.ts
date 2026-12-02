import type { DashboardData } from "./wazuh.server";
export function demoDashboard(error?: string): DashboardData {
  const now = new Date().toISOString();
  return {
    source: "demo",
    ...(error ? { error } : {}),
    agents: { active: 6, disconnected: 1, pending: 0, neverConnected: 1, total: 8 },
    agentList: [
      { name: "aws-prod-01", status: "active", os: "Amazon Linux" }, { name: "pg-main", status: "active", os: "Ubuntu" },
      { name: "win-dc-01", status: "active", os: "Windows Server" }, { name: "ubuntu-web-02", status: "active", os: "Ubuntu" },
      { name: "fw-edge", status: "disconnected", os: "pfSense" }, { name: "hr-app", status: "never_connected", os: "—" },
    ],
    alerts: [
      { id: "d1", time: now, level: 10, description: "Multiple failed SSH logins on ubuntu-web-02", agent: "ubuntu-web-02", groups: ["authentication_failures"] },
      { id: "d2", time: now, level: 7, description: "File integrity: /etc/passwd modified", agent: "pg-main", groups: ["syscheck"] },
      { id: "d3", time: now, level: 12, description: "Possible brute force against RDP", agent: "win-dc-01", groups: ["windows"] },
      { id: "d4", time: now, level: 3, description: "User login success", agent: "aws-prod-01", groups: ["authentication_success"] },
    ],
    hourly: Array.from({ length: 24 }, (_, h) => ({ t: `${String(h).padStart(2, "0")}:00`, alerts: 10 + ((h * 37) % 30), high: (h * 13) % 5 })),
    syncedAt: now,
  };
}
