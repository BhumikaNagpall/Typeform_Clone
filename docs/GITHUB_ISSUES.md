# GitHub Issues Roadmap — Typeform Builder Fullstack Clone

> **12 Scoped Engineering Issues** aligned with [ARCHITECTURE.md](./ARCHITECTURE.md).
> Bot labels: `bot:architect`, `bot:backend`, `bot:builder-ui`, `bot:respondent-flow`, `bot:qa-docs`.

---

## Dependency Overview

```mermaid
flowchart LR
    I1["#1 Monorepo & Blueprint\n(bot:architect)"] --> I2["#2 Django Models & SQLite\n(bot:backend)"]
    I2 --> I3["#3 Creator CRUD & Seed\n(bot:backend)"]
    I3 --> I4["#4 Public Submit, Upload & Sessions\n(bot:backend)"]
    I4 --> I5["#5 Analytics, Test Gen & CSV\n(bot:backend)"]
    I1 --> I6["#6 Workspace & Dark Mode\n(bot:builder-ui)"]
    I3 --> I6
    I6 --> I7["#7 3-Pane Builder & DnD\n(bot:builder-ui)"]
    I7 --> I8["#8 Themes, Workflow Logic & Share\n(bot:builder-ui)"]
    I4 --> I9["#9 Respondent Flow & Inputs\n(bot:respondent-flow)"]
    I9 --> I10["#10 Logic Stack, Sessions & Upload UI\n(bot:respondent-flow)"]
    I5 --> I11["#11 Results & Analytics UI\n(bot:qa-docs)"]
    I8 --> I11
    I10 --> I11
    I11 --> I12["#12 E2E Tests & README\n(bot:qa-docs)"]
```

---

## Issue #1: Monorepo Scaffolding, Blueprint & Shared TypeScript Contracts
- **Labels**: `bot:architect`, `priority:P0`, `infra`
- **Assigned Bot**: `bot:architect`
- **Dependencies**: None

### Description
Initialize the monorepo structure (`frontend/`, `backend/`, `docs/`, `README.md`), finalize `docs/ARCHITECTURE.md` and `docs/GITHUB_ISSUES.md`, scaffold the Next.js App Router + TypeScript + Tailwind CSS app, configure `frontend/src/types/form.ts`, `frontend/src/types/response.ts`, `frontend/src/lib/api.ts`, and Typeform design token CSS variables.

### Acceptance Criteria
- [ ] `docs/ARCHITECTURE.md` and `docs/GITHUB_ISSUES.md` committed and internally consistent.
- [ ] `frontend/` bootstrapped with Next.js App Router, TypeScript (`strict: true`), Tailwind CSS, and Lucide icons.
- [ ] `frontend/src/types/form.ts` and `frontend/src/types/response.ts` match Section 6 of `docs/ARCHITECTURE.md` 1:1.
- [ ] `frontend/src/lib/api.ts` implements typed fetch wrappers using `NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api`).
- [ ] Workspace light/dark CSS tokens (`#FAFAFA` / `#191919`, `#FFFFFF` / `#262627`) configured in `globals.css` and `tailwind.config.ts`.

---

## Issue #2: Django Project Setup & Normalized SQLite Schema
- **Labels**: `bot:backend`, `priority:P0`, `database`
- **Assigned Bot**: `bot:backend`
- **Dependencies**: `#1`

### Description
Bootstrap the Django + Django REST Framework project in `backend/` with `django-cors-headers`, SQLite (`db.sqlite3`), and `MEDIA_ROOT` configured for `backend/media/uploads/`. Implement all 9 normalized models in `forms_app/models.py` and generate initial migrations.

### Acceptance Criteria
- [ ] `backend/requirements.txt` pins `Django`, `djangorestframework`, `django-cors-headers`, and `Pillow` (optional/file support) cleanly.
- [ ] `config/settings.py` enables CORS for `http://localhost:3000`, configures `MEDIA_URL="/media/"`, `MEDIA_ROOT=BASE_DIR / "media"`, and DRF JSON defaults.
- [ ] Models implemented with exact fields/constraints from `ARCHITECTURE.md` Section 3: `ThemePreset`, `Form`, `Question`, `EndingScreen`, `LogicRule`, `FormSession`, `Response`, `ResponseAnswer`, `UploadedFile`.
- [ ] `python manage.py migrate` succeeds cleanly and creates `backend/db.sqlite3`.
- [ ] `GET /api/health/` returns `200 OK` with `{ "status": "ok", "database": "sqlite", "timestamp": ... }`.

---

## Issue #3: Creator CRUD REST APIs, Theme Presets & Demo Seed Command
- **Labels**: `bot:backend`, `priority:P0`, `api`
- **Assigned Bot**: `bot:backend`
- **Dependencies**: `#2`

### Description
Implement all Creator endpoints for forms, questions, endings, logic rules, and theme presets, plus `python manage.py seed_demo` to populate the 9 official Typeform theme presets and rich sample forms (including branching logic and sample responses) for instant evaluation.

### Acceptance Criteria
- [ ] `GET /api/themes/` returns the 9 seeded `ThemePreset` objects matching the 9 swatches in `ARCHITECTURE.md` Section 9.4.
- [ ] Form CRUD: `GET/POST /api/forms/` (with `?search=`, `?status=`, `?sort=`), `GET/PATCH/DELETE /api/forms/<id>/`, `POST /api/forms/<id>/duplicate/`, `POST /api/forms/<id>/publish/`.
- [ ] Creating a form auto-creates 1 default `Question` (`short_text`) and 1 default `EndingScreen` (`is_default=True`).
- [ ] Question CRUD: `POST /api/forms/<id>/questions/`, `PATCH/DELETE /api/forms/<id>/questions/<qid>/`, `POST .../duplicate/`, `POST .../reorder/` (normalizes contiguous `order` indices).
- [ ] Ending CRUD (`/endings/`) prevents deleting the last remaining ending (`400 Bad Request`).
- [ ] LogicRule CRUD (`/logic-rules/`) validates `source_question`, `target_question`, and `target_ending` belong to the same form.
- [ ] `python manage.py seed_demo` is idempotent and seeds themes + demo forms.

---

## Issue #4: Public Respondent APIs, Server Validation, File Upload & Session Tracking
- **Labels**: `bot:backend`, `priority:P0`, `api`, `bonus`
- **Assigned Bot**: `bot:backend`
- **Dependencies**: `#2`, `#3`

### Description
Implement public no-auth respondent endpoints: fetching published forms by slug, tracking incremental `FormSession` views/starts/partial answers, handling real multipart file uploads (`file_upload`), and validating/persisting final submissions (`Response` + `ResponseAnswer`) with branching-aware required checks.

### Acceptance Criteria
- [ ] `GET /api/public/forms/<slug>/` returns `404` for `draft` forms and `PublicFormDetail` for `published` forms.
- [ ] `POST /api/public/forms/<slug>/sessions/` initializes `FormSession` (`viewed_at`); `PATCH .../sessions/<token>/` updates `has_started`, `started_at`, `partial_answers`, `visited_question_ids`, `last_question_id`, `duration_seconds`.
- [ ] `POST /api/public/forms/<slug>/upload/` validates file extension (`allowed_extensions`, blocking executable extensions) and size (`max_size_mb`), saves to `backend/media/uploads/<form_id>/`, and returns `UploadedFileRef`.
- [ ] `GET /api/files/<file_id>/download/` streams stored files with safe headers (`?inline=1` supported for image/PDF preview).
- [ ] `POST /api/public/forms/<slug>/submit/` and `POST /api/forms/<id>/preview-submit/` validate `required` (on `visited_question_ids`), `email` format, `number` min/max, `multiple_choice`/`dropdown` choice membership, `yes_no` boolean, `rating` bounds, and `file_upload` file existence.
- [ ] Submission marks linked `FormSession` as `is_completed=True` and returns `{ response_id, submitted_at, ending }`.

---

## Issue #5: Results Analytics API, Test Response Generator & CSV Export
- **Labels**: `bot:backend`, `priority:P1`, `api`, `bonus`
- **Assigned Bot**: `bot:backend`
- **Dependencies**: `#4`

### Description
Implement Results endpoints powering the 3 Results sub-tabs (`Form performance`, `Response summary`, `Responses`), realistic synthetic test response generation, and streaming UTF-8 CSV export.

### Acceptance Criteria
- [ ] `GET /api/forms/<id>/responses/` supports `?search=`, `?include_test=`, `?limit=`, `?offset=` and returns `answers_preview` + `answers`.
- [ ] `GET /api/forms/<id>/responses/<rid>/` and `DELETE /api/forms/<id>/responses/<rid>/` work cleanly.
- [ ] `POST /api/forms/<id>/responses/generate-test/` generates 1 realistic response following the form's actual questions & logic rules (`is_test=True`).
- [ ] `GET /api/forms/<id>/analytics/` returns `performance` (`views`, `starts`, `submissions`, `completion_rate`, `avg_duration_seconds`), `funnel` (per-question `reached_count`, `answered_count`, `dropoff_count`, `dropoff_rate`), and `question_summaries` (distributions, averages, recent text values).
- [ ] `GET /api/forms/<id>/responses/export/` returns `text/csv` with `Content-Disposition: attachment` containing metadata columns (`Submitted At`, `Response ID`, `Device`, `Duration (s)`, `Is Test`) + dynamic columns per question.

---

## Issue #6: Creator Workspace (`/`), Form CRUD, Dark Mode & Coming Soon Modals
- **Labels**: `bot:builder-ui`, `priority:P0`, `frontend`
- **Assigned Bot**: `bot:builder-ui`
- **Dependencies**: `#1`, `#3`

### Description
Build the Creator Workspace at `/` matching Typeform's clean workspace aesthetic (`#FAFAFA` light / `#191919` dark), left workspace sidebar (`My workspace`, `+ Create a new form`, mocked workspace links), search/filter/sort bar, List/Grid toggle, form CRUD actions, Dark Mode toggle persisted in `localStorage`, and Typeform-styled Coming Soon modal (`Invite`).

### Acceptance Criteria
- [ ] Workspace displays all forms from `GET /api/forms/` with status pill (`draft` | `published`), response count, completion rate, and relative updated time.
- [ ] Supports List and Grid views, live search, status filter, and sorting (`updated_at`, `title`, `responses`).
- [ ] `+ Create a new form` modal creates blank or starter forms and navigates to `/forms/[id]/edit`.
- [ ] Row/card menu supports Edit, Preview (`/preview/[id]`), Results (`/forms/[id]/results`), Copy public link, Rename, Duplicate, and Delete (with confirmation).
- [ ] Dark Mode toggle smoothly switches Creator Workspace & Builder surfaces (`#191919` / `#262627` / `#2F2F31`) and persists across reloads.
- [ ] `Invite` button opens clean Typeform-styled "Coming Soon" modal.

---

## Issue #7: Form Builder 3-Pane Content Editor & Live Desktop/Mobile Preview
- **Labels**: `bot:builder-ui`, `priority:P0`, `frontend`
- **Assigned Bot**: `bot:builder-ui`
- **Dependencies**: `#6`

### Description
Build `/forms/[id]/edit` with Typeform's `56px` top header (`Forms > <Title>`, center tabs `Content | Workflow | Connect | Share | Results`, right `Preview`, `Share`, `Dark Mode`, `?`, `B.`) and the 3-pane `Content` editor: left outline sidebar with drag-and-drop question reordering, categorized `+ Add content` pastel modal, center interactive stage with Desktop/Mobile viewport toggle, and right Question Settings panel.

### Acceptance Criteria
- [ ] Inline form title editing in top header auto-saves via `PATCH /api/forms/<id>/`.
- [ ] Left outline lists Welcome Screen toggle, drag-and-drop Questions (using `@dnd-kit` or HTML5 DnD synced to `POST .../reorder/`), Ending Screens, and `+ Add content` button.
- [ ] `+ Add content` modal displays exact categorized pastel badges (Contact info `#FCE7F3`, Choice `#EDE9FE`, Rating `#D1FAE5`, Text `#DBEAFE`, Other `#FEF3C7`, Structure `#F3F4F6`, and `Payment` Pro/Coming Soon item).
- [ ] Supports adding, editing, duplicating, and deleting all question types (`short_text`, `long_text`, `multiple_choice`, `dropdown`, `email`, `number`, `yes_no`, `rating`, `file_upload`) and Ending screens.
- [ ] Right Question panel edits `title`, `description`, `required`, and type-specific settings (choices CRUD, `allow_multiple`, `min`/`max`, `max_rating`, `shape`, `max_size_mb`, `allowed_extensions`).
- [ ] Center live preview faithfully renders the selected Welcome/Question/Ending with Desktop & Mobile frame toggle.

---

## Issue #8: Theme Designer, Workflow Logic Editor, Connect (Mocked) & Share Tabs
- **Labels**: `bot:builder-ui`, `priority:P1`, `frontend`, `bonus`
- **Assigned Bot**: `bot:builder-ui`
- **Dependencies**: `#7`

### Description
Implement the `Design` sub-panel (9 preset theme swatches + custom theme editor), right-panel `Logic +` and `Workflow` tab (Logic Jump rule editor + mocked Actions), `Connect` tab (Coming Soon integration cards), and `Share` tab (Publish/Unpublish switch, shareable `/f/<slug>` URL, copy button, and embed snippet).

### Acceptance Criteria
- [ ] `Design` panel renders all 9 preset swatches (`#86A329`, `#5CD6C8`, `#FBCE37`, `#FA6B05`, `#379CFB`, `#D65C99`, `#521442`, `#026451`, `#0487AF`), custom background/question/answer/button colors, background gradient/image URL, font family, button radius, alignment, and size.
- [ ] `Workflow` tab & right-panel `Logic +` support creating, ordering, editing, and deleting `LogicRule` rules (`equals`, `not_equals`, `contains`, `gt`, `lt`, `is_answered` -> target `question` or `ending`), plus a visual flow summary and mocked `Actions` Coming Soon section.
- [ ] `Connect` tab displays polished Typeform-styled cards (Slack, Google Sheets, Webhooks, HubSpot, Notion) with "Coming Soon" badges/modals.
- [ ] `Share` tab toggles `published`/`draft` via `POST /api/forms/<id>/publish/`, displays live `/f/<slug>` link with one-click copy, and shows HTML iframe embed snippet.

---

## Issue #9: Respondent Flow Player (`/f/[slug]` & `/preview/[id]`), Transitions & All Input Types
- **Labels**: `bot:respondent-flow`, `priority:P0`, `frontend`
- **Assigned Bot**: `bot:respondent-flow`
- **Dependencies**: `#4`

### Description
Build the full-screen Typeform Respondent experience shared by `/f/[slug]` (public) and `/preview/[id]` (creator preview with device frame switcher), featuring 400ms vertical slide/fade transitions, exact Typeform question UI (`1 →`, underline inputs, `[A]/[B]/[C]` keycaps, `OK ✓`, `press Enter ↵`), keyboard shortcuts, top `4px` progress bar, and bottom-right `▲`/`▼` + `Powered by Typeform` pill.

### Acceptance Criteria
- [ ] `/f/[slug]` loads published form without authentication; shows clean friendly 404/unpublished state if `draft`.
- [ ] `/preview/[id]` loads any form (draft or published) with a sleek Desktop/Mobile preview bar at top.
- [ ] Smooth `400ms` vertical slide + fade transitions between Welcome, Questions, and Ending slides.
- [ ] Implements all question types with client validation: `short_text`, `long_text`, `email`, `number` (min/max), `multiple_choice` (single & multi-select with `[A]`/`[B]`/`[C]` keycaps), `dropdown`, `yes_no` (`Y`/`N` keycaps), `rating` (`1..N` star/heart/thumb keycaps), `file_upload`, and `payment` (non-blocking Coming Soon notice).
- [ ] Keyboard navigation: `Enter` advances (or `Shift+Enter` for newline in `long_text`), `ArrowUp`/`ArrowDown` navigate, letter/number keys select options when input isn't focused.
- [ ] Ending screen renders `title`, `description`, optional confetti, and action button (restart or external redirect).

---

## Issue #10: Respondent Logic Jump Engine, History Stack, Partial Sessions & File Upload UI
- **Labels**: `bot:respondent-flow`, `priority:P1`, `frontend`, `bonus`
- **Assigned Bot**: `bot:respondent-flow`
- **Dependencies**: `#9`

### Description
Implement `frontend/src/lib/logic.ts` matching Section 7 of `ARCHITECTURE.md`, wire branching history stack (`historyStack`) so Back (`▲`) retraces jumped paths accurately, integrate incremental `FormSession` syncing (`POST /sessions/`, `PATCH /sessions/<token>/`), and complete the drag-and-drop `FileUploadField` with upload progress and file preview.

### Acceptance Criteria
- [ ] `evaluateNextStep()` evaluates ordered `LogicRule`s for the current question and falls back to sequential next question or default ending.
- [ ] Progress bar calculates accurate progress based on remaining path length; `▲` Back pops `historyStack` to return to the exact prior question in a branched flow.
- [ ] `FormSession` records View on mount, Start on first interaction/advance, and patches `partial_answers` + `visited_question_ids` + `last_question_id` on every step.
- [ ] `FileUploadField` validates size/extension client-side, uploads via `POST /api/public/forms/<slug>/upload/`, shows filename/size/remove button, and attaches `UploadedFileRef` to the answer.
- [ ] Final submit calls `/submit/` (or `/preview-submit/` in draft preview) with `visited_question_ids` and transitions to the resolved `EndingScreen`.

---

## Issue #11: Results & Analytics Dashboard (`/forms/[id]/results`)
- **Labels**: `bot:qa-docs`, `priority:P1`, `frontend`, `bonus`
- **Assigned Bot**: `bot:qa-docs`
- **Dependencies**: `#5`, `#8`, `#10`

### Description
Build the 3-tab Results dashboard at `/forms/[id]/results` (`104px` header with `Form performance`, `Response summary`, `Responses`), featuring KPI cards, per-question drop-off funnel, summary charts/distributions, searchable submissions table, slide-over response detail drawer with uploaded file download/inline preview, `Generate test response`, and `Export CSV`.

### Acceptance Criteria
- [ ] `Form performance` tab displays `Views`, `Starts`, `Submissions`, `Completion rate %`, `Avg time to complete`, and a per-question drop-off funnel table/bars.
- [ ] `Response summary` tab displays per-question visual breakdowns (bar counts/% for choices & yes/no, average & distribution for rating/number, latest text/file entries).
- [ ] `Responses` tab lists submissions with search, test-response toggle/badge, delete response action, `Generate test response` button, and `Export CSV` download button.
- [ ] Clicking any row opens `ResponseDetailDrawer` displaying all answered questions, metadata (device, duration, timestamp), and clickable download + inline image preview for `file_upload` answers.

---

## Issue #12: Automated Tests, Verification & `README.md` Documentation
- **Labels**: `bot:qa-docs`, `priority:P1`, `testing`, `docs`
- **Assigned Bot**: `bot:qa-docs`
- **Dependencies**: `#5`, `#11`

### Description
Write thorough Django automated tests covering all core + bonus backend flows, verify Next.js TypeScript compilation and production build, run end-to-end smoke verification against live servers, and author a crisp root `README.md` with setup, architecture, feature matrix, and test instructions.

### Acceptance Criteria
- [ ] Django test suite (`python manage.py test`) passes 100%: form/question CRUD, reorder/duplicate, logic-jump validation & submit, partial session analytics & drop-off funnel, file upload validation/download, CSV export, and `seed_demo`.
- [ ] Frontend `npx tsc --noEmit` and `npm run build` pass with zero TypeScript or build errors.
- [ ] End-to-end manual/automated verification confirms Workspace -> Builder -> Publish -> Public `/f/<slug>` (including logic jump + file upload) -> Results & CSV export all persist in SQLite.
- [ ] Root `README.md` documents prerequisites, backend & frontend setup commands, `seed_demo`, API overview, Core + Bonus checklist, and screenshot/walkthrough notes.

---

## Automated GitHub Issue Creation Script (`gh` CLI)

> Run this script from the repository root once GitHub remote (`origin`) is attached and `gh auth status` is authenticated.

```bash
#!/usr/bin/env bash
set -euo pipefail

# 1. Create required labels (idempotent with --force)
declare -A LABELS=(
  ["bot:architect"]="0E8A16"
  ["bot:backend"]="1D76DB"
  ["bot:builder-ui"]="5319E7"
  ["bot:respondent-flow"]="D93F0B"
  ["bot:qa-docs"]="FBCA04"
  ["priority:P0"]="B60205"
  ["priority:P1"]="E99695"
  ["bonus"]="026451"
  ["infra"]="C5DEF5"
  ["database"]="BFD4F2"
  ["api"]="C2E0C6"
  ["frontend"]="D4C5F9"
  ["testing"]="FEF2C0"
  ["docs"]="E6E6E6"
)

for label in "${!LABELS[@]}"; do
  gh label create "$label" --color "${LABELS[$label]}" --force >/dev/null
done

# 2. Create the 12 issues
gh issue create --title "Issue #1: Monorepo Scaffolding, Blueprint & Shared TypeScript Contracts" \
  --label "bot:architect,priority:P0,infra" \
  --body "Assigned: \`bot:architect\` | Dependencies: None

Initialize monorepo (\`frontend/\`, \`backend/\`, \`docs/\`, \`README.md\`), finalize \`docs/ARCHITECTURE.md\` and \`docs/GITHUB_ISSUES.md\`, scaffold Next.js + TS + Tailwind, and create \`src/types/form.ts\`, \`src/types/response.ts\`, \`src/lib/api.ts\`, and Typeform CSS tokens."

gh issue create --title "Issue #2: Django Project Setup & Normalized SQLite Schema" \
  --label "bot:backend,priority:P0,database" \
  --body "Assigned: \`bot:backend\` | Dependencies: #1

Bootstrap Django + DRF + \`django-cors-headers\` + SQLite + \`MEDIA_ROOT\`. Implement all 9 normalized models (\`ThemePreset\`, \`Form\`, \`Question\`, \`EndingScreen\`, \`LogicRule\`, \`FormSession\`, \`Response\`, \`ResponseAnswer\`, \`UploadedFile\`), migrations, and \`GET /api/health/\`."

gh issue create --title "Issue #3: Creator CRUD REST APIs, Theme Presets & Demo Seed Command" \
  --label "bot:backend,priority:P0,api" \
  --body "Assigned: \`bot:backend\` | Dependencies: #2

Implement Creator CRUD endpoints for Forms, Questions (including reorder & duplicate), Endings, LogicRules, ThemePresets, and idempotent \`python manage.py seed_demo\`."

gh issue create --title "Issue #4: Public Respondent APIs, Server Validation, File Upload & Session Tracking" \
  --label "bot:backend,priority:P0,api,bonus" \
  --body "Assigned: \`bot:backend\` | Dependencies: #2, #3

Implement \`GET /api/public/forms/<slug>/\`, \`FormSession\` view/start/partial sync, multipart \`/upload/\` + \`/files/<id>/download/\`, and branching-aware validation on \`/submit/\` & \`/preview-submit/\`."

gh issue create --title "Issue #5: Results Analytics API, Test Response Generator & CSV Export" \
  --label "bot:backend,priority:P1,api,bonus" \
  --body "Assigned: \`bot:backend\` | Dependencies: #4

Implement responses list/detail/delete, \`generate-test/\`, \`analytics/\` (Views, Starts, Submissions, Completion %, Avg Time, Drop-off Funnel, Question Summaries), and streaming UTF-8 \`/responses/export/\` CSV."

gh issue create --title "Issue #6: Creator Workspace (/), Form CRUD, Dark Mode & Coming Soon Modals" \
  --label "bot:builder-ui,priority:P0,frontend" \
  --body "Assigned: \`bot:builder-ui\` | Dependencies: #1, #3

Build Workspace \`/\` with List/Grid toggle, search/filter/sort, create/rename/duplicate/delete forms, persisted Dark Mode toggle (\`#191919\`/\`#262627\`), and Typeform-styled Coming Soon modal for \`Invite\`."

gh issue create --title "Issue #7: Form Builder 3-Pane Content Editor & Live Desktop/Mobile Preview" \
  --label "bot:builder-ui,priority:P0,frontend" \
  --body "Assigned: \`bot:builder-ui\` | Dependencies: #6

Build \`/forms/[id]/edit\` 56px header, left outline with drag-and-drop question reorder, categorized pastel \`+ Add content\` modal (including \`payment\` Pro/Coming Soon), center live preview (Desktop/Mobile), and right Question Settings panel."

gh issue create --title "Issue #8: Theme Designer, Workflow Logic Editor, Connect (Mocked) & Share Tabs" \
  --label "bot:builder-ui,priority:P1,frontend,bonus" \
  --body "Assigned: \`bot:builder-ui\` | Dependencies: #7

Implement 9 theme swatches + custom theme controls, \`Workflow\` tab & right-panel \`Logic +\` rule editor + mocked Actions, \`Connect\` Coming Soon integrations, and \`Share\` publish/link/embed tab."

gh issue create --title "Issue #9: Respondent Flow Player (/f/[slug] & /preview/[id]), Transitions & All Input Types" \
  --label "bot:respondent-flow,priority:P0,frontend" \
  --body "Assigned: \`bot:respondent-flow\` | Dependencies: #4

Build full-screen Respondent player with 400ms transitions, progress bar, keyboard nav (\`Enter\`, \`ArrowUp/Down\`, \`A/B/C\`, \`Y/N\`, \`1-5\`), \`▲/▼\` + \`Powered by Typeform\` pill, and all question input components."

gh issue create --title "Issue #10: Respondent Logic Jump Engine, History Stack, Partial Sessions & File Upload UI" \
  --label "bot:respondent-flow,priority:P1,frontend,bonus" \
  --body "Assigned: \`bot:respondent-flow\` | Dependencies: #9

Implement \`src/lib/logic.ts\`, branching \`historyStack\` so Back (\`▲\`) retraces jumped paths, incremental \`FormSession\` partial-answer syncing, and drag-and-drop \`FileUploadField\`."

gh issue create --title "Issue #11: Results & Analytics Dashboard (/forms/[id]/results)" \
  --label "bot:qa-docs,priority:P1,frontend,bonus" \
  --body "Assigned: \`bot:qa-docs\` | Dependencies: #5, #8, #10

Build 104px Results header and 3 tabs: \`Form performance\` (KPIs + drop-off funnel), \`Response summary\` (charts/distributions), and \`Responses\` (table, detail drawer with file preview/download, Generate test response, Export CSV)."

gh issue create --title "Issue #12: Automated Tests, Verification & README.md Documentation" \
  --label "bot:qa-docs,priority:P1,testing,docs" \
  --body "Assigned: \`bot:qa-docs\` | Dependencies: #5, #11

Write comprehensive Django tests (\`python manage.py test\`), verify \`tsc --noEmit\` and \`npm run build\`, verify E2E flows, and write root \`README.md\`."

echo "All 12 GitHub issues created successfully."
```
