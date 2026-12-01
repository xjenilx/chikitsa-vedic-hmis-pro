# Chikitsa Vedic HMIS Pro

The world's most advanced Hospital Management Information System (HMIS) with Gemini-powered Clinical Decision Support (CDSS), Visual Ward Mapping, and Vedic Biomarker Integration.

## Stack

- **Frontend:** React 19 + TypeScript + Vite, Tailwind CSS (Play CDN), Recharts, Lucide icons
- **AI:** Google Gemini (`@google/genai`) — CDSS, risk prediction, Vedic dosha mapping, vision/radiology, TTS, Veo video, Live audio telemedicine
- **Backend (optional):** Node.js/Express with file-based persistence (`server/index.js`) that mirrors the frontend's data store for cross-device sync

## Prerequisites

- Node.js 18+

## Run Locally

```bash
# 1. Install dependencies (includes frontend + backend deps)
npm install

# 2. (Optional) Set your Gemini API key for AI features
#    Edit .env.local:
#    GEMINI_API_KEY=your_key_here
#    AI features gracefully degrade to offline fallbacks when no key is set.

# 3. Start the frontend dev server (http://localhost:3000)
npm run dev
```

### Optional persistence backend

The app works fully offline using the browser's localStorage. To enable real
persistence that survives across browsers/devices, run the Express backend:

```bash
# In a second terminal (listens on http://localhost:5000)
npm run server
```

When the backend is running, the frontend automatically detects it and keeps a
snapshot of its data store in sync (data is saved to `server/data/snapshot.json`).
If the backend is offline, the app silently falls back to localStorage — nothing breaks.

## Other Scripts

```bash
npm run build        # Production build to dist/
npm run preview      # Preview the production build
npm run typecheck    # TypeScript type-checking (no emit)
```

## Portals

Log in via any of the role portals on the login screen: **Admin, Doctor, Pharmacist, Receptionist, Patient**. Each gets a role-scoped sidebar, role-based dashboard, and protected navigation. Your session persists across refreshes.

## Notes

- Dark mode: toggle from the header (sun/moon icon) or in **Preferences**. Persists across sessions.
- The Gemini AI features require a valid `GEMINI_API_KEY`; without one they return graceful offline placeholders.
- Development data is seeded into localStorage on first load and can be reset by clearing site data.
