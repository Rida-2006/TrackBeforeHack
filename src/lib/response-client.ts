import { createClient } from "@supabase/supabase-js";

export type ResponseRole = "client" | "administrator" | "supervisor";

export type ResponseIncident = {
  id: string;
  source_id: string;
  title: string;
  severity: string;
  deadline_at: string;
  guidance: string;
};

export type ResponseFix = {
  id: string;
  incident_id: string;
  proposal: string;
  status: "proposed" | "approved" | "rejected";
  outcome: string | null;
};

export type PublishIncident = {
  p_source_id: string;
  p_title: string;
  p_severity: string;
  p_deadline_at: string;
  p_guidance: string;
};

type ReadOnlyTable<Row> = { Row: Row; Insert: never; Update: never; Relationships: [] };
type Rpc<Args> = { Args: Args; Returns: undefined };
type ResponseDatabase = {
  public: {
    Tables: {
      response_members: ReadOnlyTable<{ role: ResponseRole }>;
      response_incidents: ReadOnlyTable<ResponseIncident & { created_at: string }>;
      response_fixes: ReadOnlyTable<ResponseFix & { created_at: string }>;
    };
    Views: Record<never, never>;
    Functions: {
      publish_response_incident: Rpc<PublishIncident>;
      propose_response_fix: Rpc<{ p_incident_id: string; p_proposal: string }>;
      review_response_fix: Rpc<{ p_fix_id: string; p_approve: boolean }>;
      complete_response_fix: Rpc<{ p_fix_id: string; p_outcome: string }>;
    };
  };
};

const url = import.meta.env["VITE_RESPONSE_SUPABASE_URL"];
const key = import.meta.env["VITE_RESPONSE_SUPABASE_PUBLISHABLE_KEY"];
let client: ReturnType<typeof createClient<ResponseDatabase>> | undefined;

export function getResponseClient() {
  if (!url || typeof key !== "string" || !key.startsWith("sb_publishable_")) return undefined;
  return (client ??= createClient<ResponseDatabase>(url, key, {
    auth: { storageKey: "trackbeforehack.response-session" },
  }));
}
