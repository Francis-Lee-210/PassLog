# Project Risk Plan (v2)

## 1. Objectives and Description

This risk plan aims to identify the main risks that may arise during the project development process, assess their impact and likelihood, and propose operational response measures. The goal is to maximize the delivery quality and team stability of the project within a limited time.

---

## 2. Risk Register (with Owners & Concrete Mitigation)

Legend: Likelihood (L) / Impact (I) / Exposure (E = L×I) on 1–5 scale. Status uses RAG (🔴/🟠/🟢).

| # | Risk | L | I | E | Trigger & Threshold | Mitigation (Preventive) — **Action → Owner (Backup)** | Contingency (Reactive) — **Action → Owner (Backup)** | Status |
|---|---|---:|---:|---:|---|---|---|:--:|
| 1 | **Schedule Slippage** (tasks take longer than planned) | 3 | 4 | 12 | Daily burn-down off by >1 task or due date at risk (>48h) | - Split tasks ≤1 day each → **Francis** (Team) <br/> - Daily 10-min stand-up, update board → **All** (Francis) <br> - Blockers escalated within 12h → **Owner** (Francis) | - Re-scope low-priority items (T2) to Stretch → **Francis** (PO proxy) <br> - Pair-program to unblock (≤2h) → **Owner** (Backup) | 🟠 |
| 2 | **Scope Creep / unclear requirements** | 3 | 4 | 12 | New change requests not in Sprint plan | - Freeze Sprint scope; changes go to backlog → **Francis** <br> - Keep “walking skeleton” demo goal visible → **Francis** | - Move extras to Sprint 2; communicate change log to teacher → **Francis** | 🟢 |
| 3 | **DB Design Mistakes** (foreign keys, cascades) | 2 | 5 | 10 | Failing FK tests; delete doesn’t cascade | - ER review checklist; PRAGMA `foreign_keys=ON` in init → **Jessie** (Francis) <br> - Add sample data + cascade test cases → **Jessie** | - Hotfix SQL migration; adjust ON DELETE CASCADE; re-seed → **Jessie** (Francis) | 🟢 |
| 4 | **Auth/Authorization Issues** (JWT, admin check) | 3 | 4 | 12 | 401/403 misfiring in smoke tests | - Middleware unit test (login, admin) → **Francis** (Dahlia) <br> - Protect write endpoints by default → **Francis** | - Temporary feature flag to bypass FE; verify with curl; patch rules → **Francis** (Dahlia) | 🟠 |
| 5 | **File Upload Security** (image type/size, path traversal) | 2 | 5 | 10 | Upload accepts non-image or >5MB | - Multer single-file + MIME whitelist + size limit → **Jessie** (Francis) <br> - Random filename; serve from read-only `/uploads` → **Jessie** | - Auto-clean invalid files; disable route; fallback to placeholder covers → **Jessie** (Francis) | 🟢 |
| 6 | **Front-end Integration Risk** (API/contract mismatch) | 3 | 3 | 9 | FE error from missing fields or 500s | - Contract-first: use `/docs/api-design-draft-EN-ZH.md` → **Francis** (Owners) <br> - Provide mock JSON & curl scripts → **Owners** (Francis) | - Adjust FE mapping quickly; add compatibility fields; hotfix BE serializer → **Owner** (Francis) | 🟠 |
| 7 | **Git Conflicts / Branching** | 3 | 3 | 9 | >2 conflicts or blocked merge >12h | - Git policy: feature branches; PR review ≤12h → **Francis** (All) <br> - Prettier/ESLint to reduce diff noise → **Ryan** | - Manual merge by lead; if blocked, cherry-pick critical commits → **Francis** | 🟢 |
| 8 | **Comments Complexity** (nesting/ordering) | 2 | 4 | 8 | Rendering breaks for replies; API slow | - Limit depth to 1–3; flatten with `parentId` → **Dahlia** (Francis) <br> - Indexes on `(postId, createdAt)` → **Jessie** | - Temporarily disable nesting; show flat list; fix later → **Dahlia** (Francis) | 🟢 |
| 9 | **Low Test Coverage on Critical Paths** | 3 | 3 | 9 | Critical endpoint lacks smoke test | - Minimal smoke tests: login, create post, list, comment, admin list/delete → **Francis** (Owners) | - Manual regression checklist; capture curl outputs as evidence → **All** (Francis) | 🟠 |
| 10 | **Team Availability** (illness, time clash) | 3 | 3 | 9 | No progress for 24h by owner | - Pair backup per task (see table) → **Francis** <br> - Post daily status in Issues → **All** | - Reassign at stand-up; redistribute points to available members → **Francis** | 🟢 |
| 11 | **Performance / Pagination** (large lists) | 2 | 3 | 6 | FE slow render >1s or DB full scan | - Always paginate; cap size≤50; DB indexes → **Ryan** (Jessie) | - Reduce page size default; add lightweight fields only → **Ryan** (Jessie) | 🟢 |
| 12 | **Demo/Deployment Risk** (network/runtime errors) | 3 | 4 | 12 | Demo fails or env not reproducible | - One-click run script & seed data → **Francis** (Jessie) <br> - **Rehearsal + backup demo video (D-1)** → **Ryan** (Francis) | - Switch to local demo with screenshots/video; share logs to teacher → **Francis** (Ryan) | 🟠 |
| 13 | **Lack of Progress Visibility** | 3 | 3 | 9 | Teacher lacks evidence of progress | - Update GitHub Project daily; attach screenshots to Issues → **All** (Francis) | - Prepare weekly summary post with links & images → **Francis** (Owners) | 🟢 |

---

## 3. Owner Matrix (DRI & Backup by Task/Area)
| Area | DRI | Backup | Notes |
|---|---|---|---|
| DB schema & cascade | Jessie | Francis | SQLite, `PRAGMA foreign_keys=ON` |
| Posts & uploads | Jessie | Francis | Upload security & cover integration |
| Comments | Dahlia | Francis | Depth limit; flattened API |
| Admin API | Francis | Dahlia | List users & delete (cascade) |
| UI shell & lists | Ryan | Jessie | Router, list/detail views |
| Build & lint | Ryan | Francis | ESLint/Prettier |
| Release & demo | Francis | Ryan | One-click run, seed data, video backup |
| Risk register upkeep | Francis | — | Update after stand-ups and sprint review |

---

## 4. Monitoring & Cadence
- **Daily (10 min)** stand-up: risks 1–3 first; update RAG & blockers; owners confirm next 24h plan.
- **Every 2 days** smoke tests (curl scripts) by owner; upload evidence to Issues.
- **D-1 before demo**: full rehearsal + **record backup video**; freeze changes except hotfixes.
- **Post-sprint**: review risk outcomes; close or roll over with new owners/dates.
