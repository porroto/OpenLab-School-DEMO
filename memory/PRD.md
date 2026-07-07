# OpenLab · Smart Academic Token (S.A.T.) — Product Requirements

## Original Problem Statement
Combined public website + role-based dashboard MVP for OpenLabs powered by S.A.T. — a Web3 learning ecosystem that lets teachers issue tamper-proof academic badges to students. Blend of EdTech + academic credibility + subtle Web3. Roles: Teacher, Student, Admin, Family.

## User Choices (from ask_human, Feb 2026)
- Phase 1 scope: Public homepage + Teacher Issue-Badge flow + Student badge wallet (aha moment)
- Auth: mock role-switcher (Teacher/Student enabled; Admin/Family "Soon")
- Persistence: MongoDB
- Web3: visual only ("verified on-chain" hashes + IPFS CID stubs)
- Brand: defaults from brief (calm blues + deep navy + academic accents)

## Personas
- **Teacher (Ms. Chen)** — picks a student, reviews evidence, issues a badge in <1 min.
- **Student (Maya, Jordan, …)** — sees badges land in their academic wallet with verification metadata.
- **Admin/School Leader** — impact & adoption reporting (Phase 2).
- **Family/Parent** — plain-language explanations of what the badge means (Phase 2).

## Architecture
- Backend: FastAPI + Motor (MongoDB). Idempotent startup seed for 5 students & 6 badge templates.
- Frontend: React 19 + React Router 7 + Tailwind + shadcn/ui + sonner toasts.
- No 3rd-party integrations in Phase 1 (all Web3 metadata is visual/stub).

## Phase 1 — Implemented (Feb 2026)
- Public landing page: navy hero with floating "verified" badge card, Mission, How-it-works (4 steps), S.A.T. Protocol bento, Pilot/CTA section, footer.
- `/dashboard` shell with role switcher.
- Teacher view: student list → template grid → evidence review → optional teacher note → "Issue Badge" success state → auto-switch to student wallet.
- Student view: profile hero (name, grade, wallet), badge wallet grid, badge detail dialog (tx hash + IPFS CID + share/close).
- Backend endpoints: `/api/students`, `/api/badge-templates`, `/api/evidence/{sid}/{tid}`, `/api/badges` (list, filter by student), `/api/badges/issue`.

## Phase 2 — Iteration 5 (Feb 2026) ✅ · Emergent Google Auth
- **Emergent-managed Google login** at Landing (`Sign in with Google` button) and hero CTA. Dynamic `window.location.origin + '/dashboard'` redirect (no hardcoded fallbacks).
- **Backend**: `POST /api/auth/session` (session_id exchange via `demobackend.emergentagent.com/auth/v1/env/oauth/session-data`), `GET /api/auth/me`, `POST /api/auth/logout`. httpOnly `session_token` cookie (7-day, `secure`, `samesite=none`, tz-aware expiry).
- **Role mapping**: `role_map` collection seeded with 4 demo emails (teacher/admin/family/student). New emails default to `student`. Role stored on user doc.
- **Frontend**: `AuthProvider` (3-state: null/user/false), synchronous `session_id=` short-circuit in AppRouter, `AuthCallback` with `useRef` guard, `ProtectedRoute` wraps `/dashboard`.
- **Dashboard header**: user chip with avatar + name + logout button. RoleSwitcher retained as a demo pivot but defaults to the authenticated user's role.
- Docs: `/app/auth_testing.md` + updated `/app/memory/test_credentials.md`.

## Phase 2 — Iteration 4 (Feb 2026) ✅ · Shareable public badge page + Privacy/consent layer
- **Public badge page** at `/badges/:id` — visual-only verified credential card that anyone (parents, colleges, employers) can view via a link. Shows only **first name + grade** (never last name or wallet address).
- **Privacy-by-default gate**: `Student.share_consent` defaults to `false`. Unshared badges show a Lock + "This portfolio is private" state.
- **Family consent toggle** — Switch in Family view roundtrips `PATCH /api/students/{id}/consent`.
- **AI audit log** — every AI draft is now written to `ai_drafts` collection with prompt, draft, model, timestamp for full school compliance review.
- **Admin audit widget** — shows counts of AI drafts + family requests via new `GET /api/admin/audit`.
- **Share links updated** — Student view badge dialog now copies `${origin}/badges/{id}` (the real public URL).
- Testing agent iteration_5: **100 % backend + ~100 % frontend** (one MEDIUM test-id fix applied post-report).

## Phase 2 — Iteration 3 (Feb 2026) ✅ · AI-suggested growth summaries
- **Claude Sonnet 4.5** (via Emergent Universal LLM Key + `emergentintegrations`) drafts warm, 2-3-sentence teacher responses from student badge history + family request context.
- **"Draft with AI"** button lives inside the Teacher Inbox Respond dialog; teacher always edits & approves before publishing (matches the "AI suggests, teacher approves" principle).
- **Backend endpoint**: `POST /api/family/requests/{id}/ai-draft` → `{ draft_note }`. Uses `anthropic/claude-sonnet-4-5-20250929`.
- **Env**: `EMERGENT_LLM_KEY` added to `/app/backend/.env`.
- Testing agent iteration_4: **100 % backend + 100 % frontend**, no failures. Response time ~6-7s.

## Phase 2 — Iteration 2 (Feb 2026) ✅
- **OpenLab Family View** unlocked as 4th role — growth story hero (student name, plain-language summary, strengths chips, suggested next step), recent badges with per-category friendly explanations, and guidance-request history.
- **Family Learning Request** modal: 7 request-type options (Explore a new strength / Reinforce an area / Understand progress / Enrichment challenge / Support at home / Ask about a badge / Schedule conversation) + optional area & note.
- **Teacher Request Inbox** at top of TeacherView with pending badge count + Respond dialog offering 7 structured response types (Recommend next badge, Home activity, Classroom support, Enrichment/Reinforcement pathway, Schedule meeting, Private note). Teacher always approves — AI does not publish.
- **Backend**: `/api/family/overview/{sid}`, `/api/family/requests` (GET/POST), `/api/family/requests/{id}/respond`, `/api/family/response-types`.
- Testing agent iteration_3: **100 % backend + 100 % frontend**, no failures.

## Phase 2 — Iteration 1 (Feb 2026) ✅
- **Portfolio language migration**: renamed "Digital Wallet Setup" → **OpenLab Portfolio** across seed, DB (idempotent migration on startup for legacy templates & issued badges), landing, and student UI. Wallet jargon retained in admin/tech views only.
- **Admin/School-Leader dashboard** unlocked in role switcher — 4 impact stat cards, by-category & by-level bar breakdowns, teacher adoption list, recent verification records feed. Endpoint: `GET /api/admin/stats`.
- **Docs & metadata artifacts** written to `/app/docs/` (openlab_portfolio_badge.md, openlab_portfolio_badge_instructions.md, portfolio_language_migration.md) and `/app/metadata/openlab_portfolio_metadata.json`.
- Testing agent iteration_2: **100 % backend + 100 % frontend**, no failures.

## Phase 2 — Backlog
### P0
- Admin/School dashboard: badge activity, teacher adoption, verification records, impact metrics
- Family view: plain-language explanations of earned badges + student growth summary
### P1
- Real teacher auth (JWT or Emergent Google login) + class management
- Class creation, roster import (CSV), invite links
- Achievement timeline (chronological narrative for student profile)
- Shareable public badge/identity page (`/badges/:id`)
- Badge template editor for teachers/admins
### P2
- Real wallet-connect + on-chain badge issuance (EAS attestations)
- IPFS pinning for badge metadata (Pinata / web3.storage)
- Roadmap + Partners/Grants credibility sections on marketing site
- STEM/Digital-literacy challenge microsites
- FERPA/COPPA compliance flows + parent consent

## Test Credentials
See `/app/memory/test_credentials.md` — mock role switcher, no login.
