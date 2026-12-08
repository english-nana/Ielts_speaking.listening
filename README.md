# IELTS Listening & Speaking (IELTS Basic)

Interactive web application for practicing **IELTS Listening** (15 audio exercises with live teacher monitoring) and **IELTS Speaking Part 1** (45 topics, 257 questions, audio recording, and automated two-stage evaluation with 6-hour scheduled release).

## Tech Stack
- **Frontend:** Plain HTML5, CSS3, and vanilla JavaScript (hosted on GitHub Pages — no build step required).
- **Backend & Database:** Supabase (Auth, PostgreSQL with RLS, Private Storage bucket `speaking-recordings`, Realtime Live Listening channel, and `pg_cron`).
- **Speaking Evaluation:** Supabase Edge Function (`supabase/functions/grade-speaking/index.ts`) running on Deno, using multi-key Gemini rotation and IELTS Speaking Band Descriptors grounded in the course's model answers.

## Project Structure
- `index.html`, `teacher.html` — Root entry pages (kept at root for GitHub Pages and Supabase OAuth redirect URLs).
- `config/` — Public Supabase configuration (`supabase-config.js`).
- `data/` — Static datasets (`listening-data.js`, `speaking-part1-data.js`).
- `utils/` — Pure shared helper functions (`ielts-helpers.js`).
- `components/` — Reusable HTML review & results renderers (`review-renderers.js`).
- `services/` — Supabase Auth, Storage, paginated DB queries, and Edge Function client (`supabase-client.js`).
- `features/` — Feature modules (`listening/app.js`, `speaking/speaking-studio.js`, `teacher/teacher-portal.js`).
- `styles/` — Shared and feature stylesheets (`main.css`, `speaking.css`).
- `assets/audio/` — Listening MP3 tracks (`53.mp3`–`67.mp3`).
- `docs/` — Architecture map (`PROJECT_MAP.md`) and IELTS reference materials.
- `supabase/` — SQL schema (`supabase-setup.sql`) and Edge Function (`functions/grade-speaking/index.ts`).

## Running Locally
Serve the project over a local HTTP server (required for microphone recording, Web Speech, and Supabase Auth redirects):

```bash
python3 -m http.server 8080
```

Then open:
- Student workspace: `http://localhost:8080/index.html`
- Teacher portal: `http://localhost:8080/teacher.html`

## Supabase Setup & Deployment
1. **Frontend config:** Public URL and publishable anon key live in `config/supabase-config.js` (safe for browser use via RLS).
2. **Database & Storage:** Run `supabase/supabase-setup.sql` in the Supabase SQL Editor to create tables, RLS policies, triggers, RPCs, and the private `speaking-recordings` storage bucket.
3. **Edge Function Secrets (`Edge Functions -> Secrets`):**
   - `GEMINI_API_KEYS`: Comma- or newline-separated Gemini API keys for automatic round-robin rotation.
   - `GEMINI_API_KEY`: Optional single/fallback key.
   - `CRON_SECRET`: Shared secret header (`x-cron-secret`) for scheduled queue processing.
4. **Deploy Edge Function:** Deploy `supabase/functions/grade-speaking/index.ts` under the function name **`grade-speaking`** and disable **Verify JWT with legacy secret** in the function's settings.
5. **Auto-retry Queue (`pg_cron`):** Enable the 2-minute `ielts-grade-speaking-queue` cron job documented at the end of `supabase/supabase-setup.sql`.

## Documentation
- [AGENTS.md](./AGENTS.md) — Permanent project coding and workflow rules.
- [docs/PROJECT_MAP.md](./docs/PROJECT_MAP.md) — Detailed directory layout, script load order, and data flows.
