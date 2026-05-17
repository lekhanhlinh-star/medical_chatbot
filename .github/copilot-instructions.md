<!-- Copilot instructions tailored to the `chatbot_healthcare/frontend` repository. -->
# Copilot / AI assistant instructions

This file is a concise, targeted guide for AI coding agents (Copilot-style assistants) to be immediately productive in this repo's frontend.

Key points (do these first)
- **Run locally:** use `npm run dev` (Vite dev server). The app expects dev proxy rules in `vite.config.js` so API calls use relative paths like `/api`, `/ask`, `/upload`, `/d-id`, and `/s3-did` in development.
- **Build / preview:** use `npm run build` and `npm run preview`.
- **Docker:** `Dockerfile` runs the dev server; `docker-compose.yml` maps port `3000` and loads `.env.local`.

Architecture & data flow (big picture)
- The app is a small React + Vite SPA under `src/`.
- `src/components/ChatPage.jsx` is the central UI/controller: user input -> `src/services/api.js` (`/ask`, `/upload`) -> server/backend (production) or proxied runpod.ai in dev.
- `src/services/did.js` handles direct D-ID API integration (create talks, upload images, poll status, extract result URLs). D-ID keys may be provided via `VITE_DID_API_KEY` or `VITE_API_AUTHORIZATION`.
- Video/audio flow:
  - Backend `/ask` can return `video_url` or `audio_base64` (see `ChatPage.jsx` handling).
  - If `responseWithAudio` is enabled, frontend creates D-ID talks using `createTalkWithText` / `createTalkAndWait` and then `waitForCompletion`.

Important files to inspect
- `vite.config.js` — dev proxy rules and important env vars (VITE_API_AUTHORIZATION, VITE_DID_API_KEY, VITE_DID_API_URL)
- `src/services/api.js` — axios instance and how frontend calls `/api`, `/ask`, `/upload`.
- `src/services/did.js` — full D-ID integration, utilities like `extractResultUrl`, `createTalkWithText`, `waitForCompletion`.
- `src/components/ChatPage.jsx` — main orchestration: localStorage keys, video/audio playback, messaging state machine.
- `Dockerfile` & `docker-compose.yml` — containerized dev expectations.

Project-specific conventions & patterns
- Relative URL usage: the frontend prefers relative API URLs so the Vite dev proxy can forward requests to external services. Do not hardcode absolute backend URLs in components; use `import.meta.env` variables where necessary.
- LocalStorage keys used across UI (search for them in `ChatPage.jsx`):
  - `selectedDoctor` (avatar image path)
  - `selectedRole` / `selectedRoleName`
  - `selectedGender`
  - `selectedSpecialty`
  - `allowAudioAutoplay` (controls unmuted autoplay behaviour)
- D-ID usage: `src/services/did.js` attempts to be resilient about response shapes. Use provided helpers like `extractResultUrl` and `createTalkWithText` instead of hand-rolling D-ID calls.
- Video playback: `ChatPage.jsx` prefers creating object URLs (blobs) to avoid CORS playback issues and contains a dev-proxy fallback `/s3-did` to fetch S3 assets through the dev server.

Environment variables of note
- `VITE_API_URL` — production API base (frontend uses empty string in dev, relying on dev proxy)
- `VITE_API_AUTHORIZATION` — Authorization token injected into api axios headers and used by vite proxy's static proxy headers
- `VITE_DID_API_KEY` — D-ID API key (may be Basic or plain token). When present vite dev proxy attaches it as a Basic auth header to `/d-id` proxy.
- `VITE_DID_API_URL` / `VITE_DID_PROXY` — alternative D-ID endpoints/proxies for production

Developer workflow tips (non-obvious)
- To run with dev proxy and environment headers, set env in `.env.local` at repo root (docker-compose references this file). Example keys: `VITE_API_AUTHORIZATION`, `VITE_DID_API_KEY`, `VITE_DID_API_URL`.
- Some server-side helpers referenced by scripts may be missing (the `server/` folder is empty). The `npm run proxy` script points to `server/dev-proxy.js` but that file is not present; treat `proxy` script as optional.
- The project contains `App.test.jsx` but no test runner in `devDependencies`. Do not assume tests run out of the box.

Safe coding / security hints
- D-ID keys are sensitive. `src/services/did.js` includes warnings: calling D-ID directly from browser exposes keys to clients. Prefer server-side proxy in production (`VITE_DID_PROXY`) to keep secrets safe.
- When adding or changing network code, prefer using existing helper functions in `src/services/` to keep response parsing and retries consistent.

Implementation examples (copyable)
- Generate a talk (reuse helpers):
  - `import { createTalkWithText, waitForCompletion } from '../services/did'`
  - `const id = await createTalkWithText(text, imageUrl, 'microsoft', voiceId)`
  - `const [videoUrl] = await waitForCompletion(id, 120, 3)`
- Call backend (server-side) endpoints with `src/services/api.js` to preserve header handling:
  - `const data = await getInitialData('gdm')`
  - `const res = await sendMessage(question, role, gender, modelType, responseWithAudio)`

When you are unsure
- If a change affects how env vars are consumed, update `vite.config.js` and `src/services/*` consistently.
- If you need a server-side secret proxy for D-ID or S3 assets, add a small express route under `server/` and update `vite.config.js` proxies or `VITE_DID_PROXY` for production.

If anything here is unclear or you'd like more detail (e.g., call/response examples from the backend, or a suggested server-proxy implementation), tell me which area to expand and I'll iterate.
