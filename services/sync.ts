// Background sync between the localStorage store and the optional backend.
// Pulls a snapshot down on first load (when local data is empty) and pushes
// local changes up (debounced) whenever the store mutates. Fully non-blocking.

import { isBackendAvailable, getSnapshot, pushSnapshot } from './apiClient';

const PREFIX = 'chikitsa_pro_v3_';
const INIT_KEY = 'chikitsa_pro_sync_init';

let pushTimer: number | undefined;
let initialized = false;

function collectLocal(): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(PREFIX)) continue;
    try {
      data[key.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(key) || 'null');
    } catch {
      /* skip malformed */
    }
  }
  return data;
}

function hasLocalData(): boolean {
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(PREFIX)) return true;
  }
  return false;
}

async function pushNow() {
  await pushSnapshot(collectLocal());
}

function schedulePush() {
  if (pushTimer) window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(pushNow, 1500);
}

export async function initSync(): Promise<boolean> {
  if (initialized) return false;
  initialized = true;

  const available = await isBackendAvailable();
  if (!available) return false;

  // On a fresh browser with no local data, adopt the backend snapshot once.
  if (!hasLocalData() && !sessionStorage.getItem(INIT_KEY)) {
    const snap = await getSnapshot();
    if (snap?.data && Object.keys(snap.data).length) {
      Object.entries(snap.data).forEach(([k, v]) => {
        try {
          localStorage.setItem(PREFIX + k, JSON.stringify(v));
        } catch {
          /* ignore */
        }
      });
      sessionStorage.setItem(INIT_KEY, '1');
      window.dispatchEvent(new CustomEvent('chikitsa-update'));
    }
  }

  // Push current state up, then keep listening for changes.
  await pushNow();
  window.addEventListener('chikitsa-update', schedulePush);
  window.addEventListener('storage', schedulePush);
  return true;
}
