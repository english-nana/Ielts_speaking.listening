# Project Map

## Directory Structure
Organized by responsibility per `AGENTS.md`. Root `index.html` and `teacher.html` remain at the repository root to preserve GitHub Pages hosting paths, existing bookmarks, and Supabase Google OAuth redirect URLs.

```text
.
├── AGENTS.md                                   # Permanent AI and project engineering rules
├── README.md                                   # Project overview, local run, and Supabase setup
├── index.html                                  # Student entry page (Hub, Listening, Speaking Part 1)
├── teacher.html                                # Clean HTML shell for Teacher Portal (JS extracted)
├── config/
│   └── supabase-config.js                      # Public Supabase URL & publishable anon key
├── data/
│   ├── listening-data.js                       # Static dataset for 15 IELTS Listening exercises
│   └── speaking-part1-data.js                  # Static dataset for 45 Speaking Part 1 topics (257 questions)
├── utils/
│   └── ielts-helpers.js                        # Pure helpers: formatting, class parsing, IELTS band math, sample lookup
├── components/
│   └── review-renderers.js                     # Reusable HTML renderers for Listening breakdown & Speaking reviews
├── services/
│   └── supabase-client.js                      # Supabase SDK wrapper: Auth, Storage, DB pagination, Edge Functions
├── features/
│   ├── listening/
│   │   └── app.js                              # Hub navigation, auth UI, Listening player/exercises, Realtime live mirror
│   ├── speaking/
│   │   └── speaking-studio.js                  # Speaking Part 1 studio, audio recorder, upload, and review display
│   └── teacher/
│       └── teacher-portal.js                   # Teacher dashboard, filtering, queue auto-drain, grading, CSV export
├── styles/
│   ├── main.css                                # Global variables, layout, Hub, Listening, and Teacher styles
│   └── speaking.css                            # Speaking Part 1 studio and review panel styles
├── assets/
│   └── audio/
│       └── 53.mp3 ... 67.mp3                   # 14 Listening audio MP3 tracks (62.mp3 uses TTS fallback)
├── docs/
│   ├── PROJECT_MAP.md                          # Architecture and module map (this file)
│   ├── IELTS Speaking Band Descriptor.pdf      # Official IELTS Speaking Band Descriptors reference
│   ├── speaking-part1-idea-bank-4.5-to-6.5.md  # Speaking Part 1 Band 4.5–6.5 idea bank reference
│   └── speaking-part1-youpass-topics.md        # Speaking Part 1 topic list reference
└── supabase/
    ├── supabase-setup.sql                      # PostgreSQL schema, RLS, triggers, RPCs, storage & cron SQL
    └── functions/
        └── grade-speaking/
            └── index.ts                        # Deno Edge Function: 2-stage audio transcription + IELTS grading
```

## Module Responsibilities & Load Order

### `index.html` (Student Workspace)
1. `@supabase/supabase-js@2` (CDN)
2. `config/supabase-config.js` -> sets `window.SUPABASE_CONFIG`
3. `utils/ielts-helpers.js` -> sets `window.IeltsHelpers`
4. `components/review-renderers.js` -> sets `window.ReviewRenderers`
5. `services/supabase-client.js` -> composes `window.ListeningCloud` & `window.SpeakingCloud`
6. `data/listening-data.js` -> Listening exercise catalog & answer keys (audio loaded from `assets/audio/`)
7. `data/speaking-part1-data.js` -> sets `window.SPEAKING_GROUPS` and `window.SPEAKING_TOPICS`
8. `features/speaking/speaking-studio.js` -> Speaking Part 1 practice studio & audio recorder
9. `features/listening/app.js` -> Main app router, auth UI, Listening engine, notifications, teacher live mirror

### `teacher.html` (Teacher Portal)
1. `@supabase/supabase-js@2` (CDN)
2. `config/supabase-config.js`
3. `utils/ielts-helpers.js`
4. `components/review-renderers.js`
5. `services/supabase-client.js`
6. `data/speaking-part1-data.js`
7. `features/teacher/teacher-portal.js`

## Speaking Grading Data Flow
1. **Student submits recording** (`features/speaking/speaking-studio.js`): uploads audio to private bucket `speaking-recordings`, saves `speaking_attempts` (`ai_status = 'pending'`, `ai_release_at = submitted_at + 6h`), and calls `services/supabase-client.js` (`invokeGradeSpeaking`) with the question's `reference_sample` from `utils/ielts-helpers.js`.
2. **Edge Function** (`supabase/functions/grade-speaking/index.ts`):
   - Claims an atomic lock via RPC `claim_speaking_attempt_lock`.
   - Downloads & repairs WebM/MP4 audio bytes if needed.
   - **Stage 1:** Verbatim transcription & pronunciation/fluency listening (`stage1_cache` checkpoint).
   - **Stage 2:** IELTS 4-criteria grading grounded in the website's model answers & vocabulary bank (`data/speaking-part1-data.js`).
   - Rotates across all keys in `GEMINI_API_KEYS` / `GEMINI_API_KEY` / `GEMINI_API_KEY_1..20` with per-key/per-model cooldowns.
3. **Queue & Teacher Controls** (`features/teacher/teacher-portal.js` + `pg_cron`):
   - `pg_cron` invokes `mode: "process_queue"` every 2 minutes.
   - Teachers can auto-drain pending attempts via **Chấm chờ**, force re-grade single attempts, or release reviews early via RPC `teacher_release_speaking_review_now`.

## Known Legacy File-Size Exceptions
- `features/listening/app.js`, `features/speaking/speaking-studio.js`, `features/teacher/teacher-portal.js`, `styles/main.css`, and `styles/speaking.css` remain larger than 300 lines after this structural reorganization so that existing closures and CSS cascades stay 100% regression-free. They can be split incrementally into smaller modules in follow-up tasks as needed.
