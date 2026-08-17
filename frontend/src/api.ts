export const API_BASE = import.meta.env.VITE_API_BASE ?? "/api";

export function getWsBase(): string {
  if (import.meta.env.VITE_WS_BASE) return import.meta.env.VITE_WS_BASE;
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws/live`;
}

export interface Station {
  id: string;
  name: string;
  status: string;
  units_processed: number;
  defects: number;
  defect_rate: number;
  average_cycle_time: number;
  last_cycle_time: number;
  target_cycle_time: number;
  downtime_seconds: number;
  jidoka_triggered: boolean;
  andon_level?: string;
  checklist?: string[];
}

export interface DashboardData {
  snapshot: {
    line_running: boolean;
    takt_time: number;
    units_completed: number;
    stations: Station[];
    events: Array<{ station_id: string; event_type: string; message: string; andon_level: string }>;
  };
  oee: {
    line: { oee_percent: number; availability: number; performance: number; quality: number };
    stations: Array<{ station_id: string; station_name: string; oee_percent: number }>;
  };
  bottleneck: {
    bottleneck: { station_name: string; gap_seconds: number; kaizen_suggestion: string } | null;
  };
  spc: {
    xbar: Array<{ index: number; value: number; ucl: number; lcl: number; center: number; out_of_control: boolean }>;
    summary: { center: number; ucl: number; lcl: number; out_of_control_count: number };
  };
}

export interface KaizenTicket {
  id: number;
  title: string;
  description: string;
  station_id: string;
  status: string;
  created_by: string;
  created_at: string;
}

export async function login(username: string, password: string) {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!response.ok) throw new Error("Login failed");
  return response.json() as Promise<{ access_token: string; role: string; username: string }>;
}

export async function fetchKaizen(): Promise<KaizenTicket[]> {
  const response = await fetch(`${API_BASE}/kaizen`);
  return response.json();
}

export async function createKaizen(token: string, payload: { title: string; description: string; station_id: string }) {
  const response = await fetch(`${API_BASE}/kaizen?token=${token}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return response.json();
}

export async function closeKaizen(token: string, ticketId: number) {
  const response = await fetch(`${API_BASE}/kaizen/${ticketId}/close?token=${token}`, { method: "PATCH" });
  return response.json();
}

export async function createQuality(token: string, payload: { station_id: string; defect_type: string; notes: string }) {
  const response = await fetch(`${API_BASE}/quality?token=${token}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return response.json();
}

export async function applyScenario(scenario: "bottleneck" | "jidoka" | "spc_drift") {
  const response = await fetch(`${API_BASE}/line/scenario`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scenario }),
  });
  return response.json();
}

export async function resetJidoka(stationId?: string) {
  const query = stationId ? `?station_id=${stationId}` : "";
  const response = await fetch(`${API_BASE}/line/reset-jidoka${query}`, { method: "POST" });
  return response.json();
}