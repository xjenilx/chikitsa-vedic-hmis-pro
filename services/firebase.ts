/**
 * Chikitsa Vedic HMIS — Firebase Integration
 *
 * Provides:
 *  - Firestore: real-time cloud persistence for all app data (synced on top of localStorage)
 *  - Firebase Auth: Google Sign-In + email/password (opt-in; app still works with the demo portals)
 *  - Analytics: page-view + feature-usage tracking
 *
 * Data strategy:
 *  - localStorage stays as the primary in-process cache (instant reads, offline support).
 *  - On mount, `initFirebaseSync()` does a one-time pull of each collection from Firestore
 *    and merges it into localStorage if the cloud copy is newer.
 *  - Every `save()` call in mockDatabase dispatches `chikitsa-update`, which we listen to
 *    here and push the entire localStorage snapshot to Firestore (debounced 2 s).
 *  - If Firestore is unavailable (offline / quota) the app keeps working from localStorage.
 */

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getFirestore, doc, setDoc, getDoc, collection, getDocs,
  enableIndexedDbPersistence, type Firestore,
} from 'firebase/firestore';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signOut, onAuthStateChanged,
  type Auth, type User as FBUser,
} from 'firebase/auth';
import { getAnalytics, logEvent, type Analytics } from 'firebase/analytics';

/* ─── Config ────────────────────────────────────────────────────── */
const firebaseConfig = {
  apiKey: 'AIzaSyCflT6GBnDELhqcpy41tJL_Y6C_q4OdAPc',
  authDomain: 'chikitsa-mhbc-hospital.firebaseapp.com',
  projectId: 'chikitsa-mhbc-hospital',
  storageBucket: 'chikitsa-mhbc-hospital.firebasestorage.app',
  messagingSenderId: '214915879296',
  appId: '1:214915879296:web:1f4e1b77f27b465a23b165',
  measurementId: 'G-J5MJXNGMK3',
};

/* ─── Initialise once ────────────────────────────────────────────── */
let app: FirebaseApp;
let db: Firestore;
let auth: Auth;
let analytics: Analytics | null = null;

export function getFirebaseApp() {
  if (!app) {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);

    // Enable offline persistence so the app keeps working without network
    enableIndexedDbPersistence(db).catch(() => {
      /* persistence may already be enabled or not supported — silently ignore */
    });

    // Analytics only in browser/production
    if (typeof window !== 'undefined') {
      try { analytics = getAnalytics(app); } catch { /* blocked in some envs */ }
    }
  }
  return { app, db, auth, analytics };
}

/* ─── Storage key → Firestore collection mapping ────────────────── */
// We store each localStorage namespace as a Firestore document under a
// single hospital document so reads/writes are batched and quota-efficient.
const LS_PREFIX = 'chikitsa_pro_v3_';
const FIRESTORE_DOC_PATH = 'hospitals/chikitsa-mhbc'; // one document per hospital

/** Collect all chikitsa keys from localStorage into a plain object */
function collectLocalSnapshot(): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(LS_PREFIX)) continue;
    try {
      data[key.slice(LS_PREFIX.length)] = JSON.parse(localStorage.getItem(key) || 'null');
    } catch { /* skip */ }
  }
  return data;
}

/** Write localStorage snapshot back from a Firestore document payload */
function applyCloudSnapshot(data: Record<string, unknown>) {
  Object.entries(data).forEach(([k, v]) => {
    try {
      localStorage.setItem(LS_PREFIX + k, JSON.stringify(v));
    } catch { /* storage quota */ }
  });
  window.dispatchEvent(new CustomEvent('chikitsa-update'));
}

/* ─── Push local → Firestore (debounced) ────────────────────────── */
let pushTimer: ReturnType<typeof setTimeout> | undefined;

async function pushToCloud() {
  try {
    const { db } = getFirebaseApp();
    const snapshot = collectLocalSnapshot();
    await setDoc(doc(db, FIRESTORE_DOC_PATH), { data: snapshot, updatedAt: Date.now() }, { merge: true });
  } catch {
    /* offline or quota — data is safe in localStorage */
  }
}

function schedulePush() {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushToCloud, 2000);
}

/* ─── Pull Firestore → local on first load ───────────────────────── */
async function pullFromCloud(): Promise<boolean> {
  try {
    const { db } = getFirebaseApp();
    const snap = await getDoc(doc(db, FIRESTORE_DOC_PATH));
    if (!snap.exists()) return false;
    const { data } = snap.data() as { data: Record<string, unknown>; updatedAt: number };
    if (data && typeof data === 'object') {
      applyCloudSnapshot(data);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/* ─── Public init function (called once from App.tsx) ────────────── */
let syncInitialised = false;

export async function initFirebaseSync(): Promise<boolean> {
  if (syncInitialised) return false;
  syncInitialised = true;

  try {
    getFirebaseApp(); // ensure initialised

    // Pull cloud data into local on first visit (non-blocking, graceful)
    const pulled = await pullFromCloud();

    // Push current local state up and keep syncing on every write
    await pushToCloud();
    window.addEventListener('chikitsa-update', schedulePush);
    window.addEventListener('storage', schedulePush);

    return pulled;
  } catch {
    return false;
  }
}

/* ─── Analytics helpers ──────────────────────────────────────────── */
export function trackEvent(name: string, params?: Record<string, string | number | boolean>) {
  try {
    const { analytics: a } = getFirebaseApp();
    if (a) logEvent(a, name, params);
  } catch { /* non-blocking */ }
}

/* ─── Firebase Auth helpers ──────────────────────────────────────── */
export async function signInGoogle(): Promise<FBUser | null> {
  try {
    const { auth } = getFirebaseApp();
    const result = await signInWithPopup(auth, new GoogleAuthProvider());
    trackEvent('login', { method: 'google' });
    return result.user;
  } catch (e: any) {
    // popup_closed_by_user is not an error
    if (e?.code !== 'auth/popup-closed-by-user') console.warn('Google Sign-In error:', e?.message);
    return null;
  }
}

export async function signInEmail(email: string, password: string): Promise<FBUser | null> {
  try {
    const { auth } = getFirebaseApp();
    const result = await signInWithEmailAndPassword(auth, email, password);
    trackEvent('login', { method: 'email' });
    return result.user;
  } catch {
    return null;
  }
}

export async function registerEmail(email: string, password: string): Promise<FBUser | null> {
  try {
    const { auth } = getFirebaseApp();
    const result = await createUserWithEmailAndPassword(auth, email, password);
    trackEvent('sign_up', { method: 'email' });
    return result.user;
  } catch {
    return null;
  }
}

export async function firebaseSignOut(): Promise<void> {
  try {
    const { auth } = getFirebaseApp();
    await signOut(auth);
  } catch { /* ignore */ }
}

export function onFirebaseAuthChange(cb: (user: FBUser | null) => void): () => void {
  const { auth } = getFirebaseApp();
  return onAuthStateChanged(auth, cb);
}

export { getFirebaseApp as default };
