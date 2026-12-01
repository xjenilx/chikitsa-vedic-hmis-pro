// Thin client for the optional Express backend (server/index.js).
// Every call fails gracefully so the app keeps working fully offline on localStorage.

const BASE_URL = 'http://localhost:5000/api';

async function fetchWithTimeout(url: string, options?: RequestInit, timeoutMs = 3000): Promise<Response> {
  const controller = new AbortController();
  const id = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(id);
  }
}

export async function isBackendAvailable(): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${BASE_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function getSnapshot(): Promise<{ data: Record<string, unknown>; lastSyncedAt: string | null } | null> {
  try {
    const res = await fetchWithTimeout(`${BASE_URL}/snapshot`);
    if (!res.ok) return null;
    return (await res.json()) as { data: Record<string, unknown>; lastSyncedAt: string | null };
  } catch {
    return null;
  }
}

export async function pushSnapshot(data: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(
      `${BASE_URL}/snapshot`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data }) },
      5000,
    );
    return res.ok;
  } catch {
    return false;
  }
}
