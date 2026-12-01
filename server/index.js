// --- Chikitsa Vedic HMIS — Backend API (Node.js / Express, ESM) ---
//
// A lightweight REST + persistence layer that mirrors the frontend's localStorage
// data so state survives across browsers/sessions and can be shared.
//
// Run:  node server/index.js    (after `npm install`)
// Then the frontend (services/sync.ts) automatically detects it on port 5000
// and keeps a backup in sync; if it is offline the app falls back to localStorage.

import express from 'express';
import cors from 'cors';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, 'data');
const DB_FILE = join(DATA_DIR, 'snapshot.json');
const PORT = process.env.PORT || 5000;

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// ---- file-backed snapshot persistence ----
async function readSnapshot() {
  try {
    if (!existsSync(DB_FILE)) return { data: {}, lastSyncedAt: null };
    const raw = await readFile(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to read snapshot:', e.message);
    return { data: {}, lastSyncedAt: null };
  }
}

async function writeSnapshot(data) {
  await mkdir(DATA_DIR, { recursive: true });
  const snapshot = { data, lastSyncedAt: new Date().toISOString() };
  await writeFile(DB_FILE, JSON.stringify(snapshot, null, 2), 'utf-8');
  return snapshot;
}

// ---- health ----
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ---- snapshot (full localStorage mirror) ----
app.get('/api/snapshot', async (_req, res) => {
  res.json(await readSnapshot());
});

app.post('/api/snapshot', async (req, res) => {
  try {
    const data = req.body?.data ?? req.body;
    const snapshot = await writeSnapshot(data);
    res.json({ ok: true, lastSyncedAt: snapshot.lastSyncedAt });
  } catch (e) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// ---- per-entity convenience routes (backed by the same snapshot) ----
function entityFromSnapshot(name) {
  return (async (_req, res) => {
    const snap = await readSnapshot();
    res.json(snap.data?.[name] ?? []);
  });
}

app.get('/api/users', entityFromSnapshot('users'));
app.get('/api/patients', entityFromSnapshot('patients'));
app.get('/api/appointments', entityFromSnapshot('appointments'));
app.get('/api/inventory', entityFromSnapshot('inventory'));
app.get('/api/bills', entityFromSnapshot('bills'));
app.get('/api/notifications', entityFromSnapshot('notifications'));

// ---- auth (simple email lookup, demo only) ----
app.post('/api/login', async (req, res) => {
  const { email } = req.body || {};
  const snap = await readSnapshot();
  const users = snap.data?.users ?? [];
  const user = users.find((u) => u.email === email);
  if (user) res.json({ success: true, user });
  else res.status(401).json({ success: false, message: 'No matching user' });
});

app.listen(PORT, () => {
  console.log(`Chikitsa API running on http://localhost:${PORT}`);
});
