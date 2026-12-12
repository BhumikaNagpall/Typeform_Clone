# Typeform Builder — Fullstack Clone

A fullstack conversational form builder replicating **Typeform's** UI, UX, 3-pane drag-and-drop builder, animated one-question-at-a-time respondent flow, conditional branching logic, custom themes, partial-response analytics, file uploads, CSV export, and dark mode.

> Built locally using a modular **multi-subagent ("bot") workflow** coordinated around [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) and [docs/GITHUB_ISSUES.md](./docs/GITHUB_ISSUES.md).

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, `@dnd-kit`, `lucide-react` | Landing page, Creator Workspace, 3-pane Builder, Workflow graph, Share/Connect, Results, Live Preview & Public Respondent Flow |
| **Backend** | Python 3.12, Django 5 + Django REST Framework, `django-cors-headers`, Pillow | REST APIs, validation engine, logic evaluation, session funnel analytics, CSV streaming, file storage |
| **Database** | SQLite (`backend/db.sqlite3`) | Normalized 9-table schema with UUID primary keys, relational snapshots, and pre-seeded demo data |

---

## Subagent ("Bot") Engineering Architecture

To keep code clean, modular, and explainable, the system was divided into **5 specialist subagent roles** backed by 12 scoped engineering issues in [docs/GITHUB_ISSUES.md](./docs/GITHUB_ISSUES.md):

| Bot / Subagent Role | Issue Scope | Owned Modules |
|---|---|---|
| **`architect-lead`** *(Lead Architect & Coordinator)* | `#1` | System contracts ([ARCHITECTURE.md](./docs/ARCHITECTURE.md)), roadmap ([GITHUB_ISSUES.md](./docs/GITHUB_ISSUES.md)), Next.js bootstrap, TypeScript interfaces (`frontend/src/types/`), API client (`lib/api.ts`), theme CSS tokens |
| **`django-backend`** *(Django & SQLite Bot)* | `#2 – #5` | Normalized ORM models (`models.py`), DRF serializers (`serializers.py`), validation & branching engine (`logic_engine.py`), analytics/CSV/synthetic response services (`services.py`), REST views (`views.py`), `seed_demo` management command, Django test suite (`forms_app/tests/`) |
| **`builder-ui`** *(Workspace & Builder UI Bot)* | `#6 – #8` | Editorial landing page (`LandingPage.tsx`), Creator Workspace (`WorkspaceShell.tsx`, `FormListTable.tsx`, `FormCardGrid.tsx`, `CreateFormStudio.tsx`, `PlansModal.tsx`), 3-pane Builder (`BuilderContentView.tsx`, `QuestionOutlineSidebar.tsx`, `AddContentModal.tsx`, `BuilderStagePreview.tsx`, `QuestionSettingsPanel.tsx`), Theme Editor (`ThemeEditorPanel.tsx`), Workflow Node Graph (`WorkflowView.tsx`), Connect & Share (`ConnectView.tsx`, `ShareView.tsx`) |
| **`respondent-ux`** *(Respondent Flow Bot)* | `#9 – #10` | Public `/f/[slug]` & `/preview/[id]` player (`RespondentPlayer.tsx`), smooth CSS slide transitions, `ProgressBar.tsx`, `WelcomeSlide.tsx`, `QuestionSlide.tsx`, `EndingSlide.tsx`, `BottomNavControls.tsx`, keyboard navigation, and modular field inputs (`TextInputField`, `ChoiceInputField`, `YesNoInputField`, `RatingInputField`, `FileUploadField`) |
| **`results-qa-docs`** *(Results, Docs & QA Bot)* | `#11 – #12` | Results dashboard (`ResultsShell.tsx`, `PerformanceTab.tsx`, `SummaryTab.tsx`, `ResponsesTab.tsx`, `ResponseDetailDrawer.tsx`), deployment configs (`render.yaml`, `backend/Dockerfile`), E2E smoke verification, and documentation (`README.md`) |

```mermaid
flowchart LR
    A["architect-lead\n(#1 Contracts & Types)"] --> B["django-backend\n(#2-#5 Models, APIs, Seed)"]
    A --> C["builder-ui\n(#6-#8 Workspace, Builder, Share)"]
    B --> C
    B --> D["respondent-ux\n(#9-#10 Player, Keyboard, Uploads)"]
    B --> E["results-qa-docs\n(#11-#12 Analytics, E2E, README)"]
    C --> E
    D --> E
```

---

## Core, Mocked & Bonus Features Matrix

### Core Features (Must Have)
- **1. Form Builder (`/forms/[id]/edit`)**
  - Create forms with editable title, welcome screen, ordered question list, and multiple endings
  - Add, edit inline, reorder via drag-and-drop (`@dnd-kit/sortable`), duplicate, move up/down, and delete questions
  - Question types: **Short Text**, **Long Text**, **Multiple Choice**, **Dropdown**, **Email**, **Number**, **Yes/No**, **Rating**, plus bonus **File Upload**
  - Per-question settings: **Required** toggle, **Description / Help text**, searchable colored-icon **Answer** type dropdown, type-specific constraints (`max_length`, `min`/`max`, choices, `allow_multiple`, `randomize`, `"Other"`, rating shape/steps), plus **Question: Text | Video** split-layout toggle
  - Desktop/Mobile live WYSIWYG canvas and interactive **Preview** (`/preview/[id]`)
- **2. Form Management (CRUD) (`/workspace`)**
  - List & Grid views showing form status (`Draft` / `Published`), response count, completion rate, search, filter (`All` / `Published` / `Draft`), and sort (`Date updated`, `Date created`, `Alphabetical`)
  - Create (blank, starter blueprint, or AI prompt studio), rename, duplicate, delete, publish/unpublish, and copy public `/f/[slug]` URL
  - Multi-workspace sidebar (`Add workspace` modal, `Rename` / `Leave` / `Delete` workspace actions) and persisted SQLite form definitions
- **3. Respondent Flow (`/f/[slug]`)**
  - Public, **no-auth-required** full-screen conversational flow
  - Smooth vertical slide/fade transitions (`400ms`), top `4px` progress bar, and bottom-right `▲` / `▼` controls
  - Full keyboard navigation (`Enter` to advance, `Ctrl/Cmd + Enter` on long text, `ArrowUp`/`ArrowDown`, `A–Z` for choices, `Y`/`N` for Yes/No, `1–9` for Rating)
  - Client-side (`validateClientAnswer`) + server-side (`validate_submission`) validation (`required`, email format, numeric bounds, choices, file extension/size)
  - Stores responses persistently in SQLite and displays the resolved Ending / Thank-You screen
- **4. Results & Responses (`/forms/[id]/results`)**
  - **Form performance**: Views, Starts, Submissions, Completion rate, Avg duration, and question-by-question drop-off funnel
  - **Response summary**: `#` / `%` toggle, distribution bars for choice/yes-no/rating questions, averages, and recent open-ended answers
  - **Responses table & drawer**: Searchable submissions table with question-type icon headers, click-to-open full submission detail drawer with Previous/Next stepping, file preview/download, delete, and **Generate test response** (`Include test` toggle)
- **5. Typeform Experience**: Neutral `#FFFFFF` / `#262627` palette, inline editing, contextual toasts, Share screen (`Copy link`, inline slug `Edit`, Link preview customizer, QR modal, Website/Email embed modals), Accessibility checker, and Plans modal (`PlansModal.tsx`).

### Mocked / Placeholder Sections ("Coming Soon")
- **Advanced logic jumps / variables / calculations**: Basic conditional branching is live; Variables, Calculations, Follow-ups, and Actions in `Workflow` display `"Coming Soon"` modals
- **Integrations & Webhooks**: `Connect` tab (`INTEGRATIONS` gallery + `WEBHOOKS` section)
- **Team collaboration & sharing**: Workspace **Invite** button & `B.` account menu **Team collaboration & sharing** modal
- **Payment question type**: Stripe checkout block flagged `Soon` in `+ Add content` and rendered as a `"Coming Soon"` block
- **Simplified Creator Auth**: Assumes default creator (`Bhumika`, accessible via top-right `B.` profile menu)

### Bonus Features (All Implemented)
- **Conditional Logic Jumps**: `Workflow` visual graph + `LogicRuleEditor` (`equals`, `not_equals`, `contains`, `gt`, `lt`, `is_empty`, `is_not_empty`, `always`) jumping to Questions or Endings
- **Custom Themes (`Design` tab)**: 9 seeded presets + custom color pickers, swatch palette, CSS gradients, background image URLs, font families (`Inter`, `DM Sans`, `Georgia`, `Playfair Display`, `Roboto Mono`), corner radius, alignment, and text size
- **CSV Export**: Streaming UTF-8 download via `GET /api/forms/<id>/responses/export/?include_test=true|false`
- **Partial-Response Tracking & Drop-off Funnel**: `FormSession` (`POST`/`PATCH /sessions/`, `pagehide` keepalive sync) computing starts, completion rate, and per-question drop-offs
- **File-Upload Question Type**: Multipart upload (`backend/media/uploads/`), extension/size validation, inline image preview, and file download in Results
- **Dark Mode**: Persistent light/dark theme toggle (`ThemeModeProvider`) across Landing, Workspace, Builder, Share, Connect, Workflow, and Results

---

## Code Modularity & Project Structure

```text
Typefont_clone/
├── README.md
├── render.yaml                       # Render backend deployment config
├── .gitignore
├── docs/
│   ├── ARCHITECTURE.md               # Schema, API contracts, UI tokens, branching algorithm
│   └── GITHUB_ISSUES.md              # 12 bot-scoped engineering issues
├── backend/                          # Django 5 + DRF + SQLite
│   ├── Dockerfile
│   ├── manage.py
│   ├── requirements.txt
│   ├── db.sqlite3                    # Pre-migrated & seeded SQLite DB
│   ├── config/                       # Django settings, root URLs, WSGI
│   └── forms_app/
│       ├── models.py                 # 9 normalized SQLite models
│       ├── serializers.py            # Creator, Public, Session & Response serializers
│       ├── logic_engine.py           # Branching evaluator & answer validation/canonicalization
│       ├── services.py               # Duplication, analytics funnel, test generator, CSV export
│       ├── views.py                  # REST API views + submission/upload handlers
│       ├── urls.py                   # /api/* routing
│       ├── management/commands/
│       │   └── seed_demo.py          # Idempotent themes + demo forms + responses seeder
│       └── tests/                    # Automated API, logic, upload & analytics tests
└── frontend/                         # Next.js 16 (App Router) + TypeScript + Tailwind v4
    └── src/
        ├── app/
        │   ├── icon.svg              # Typeform favicon
        │   ├── globals.css           # Theme tokens, dark mode & slide animations
        │   ├── page.tsx              # Marketing landing page (/)
        │   ├── workspace/            # Creator workspace & new-form AI studio
        │   ├── forms/[id]/edit/      # 3-pane Builder, Workflow, Connect & Share
        │   ├── forms/[id]/results/   # Performance, Summary & Responses
        │   ├── preview/[id]/         # Interactive Desktop/Mobile preview mode
        │   └── f/[slug]/             # Public no-auth respondent player
        ├── components/
        │   ├── layout/               # TopBuilderHeader, TypeformLogo, PlansModal, ThemeModeProvider, ToastProvider, ComingSoonModal
        │   ├── landing/              # LandingPage
        │   ├── workspace/            # WorkspaceShell, FormListTable, FormCardGrid, CreateFormStudio
        │   ├── builder/              # BuilderContentView, QuestionOutlineSidebar, BuilderStagePreview, QuestionSettingsPanel, ThemeEditorPanel, LogicRuleEditor, WorkflowView, ConnectView, ShareView, AddContentModal, questionCatalog
        │   ├── respondent/           # RespondentPlayer, WelcomeSlide, QuestionSlide, EndingSlide, ProgressBar, BottomNavControls, inputs/*
        │   └── results/              # ResultsShell, PerformanceTab, SummaryTab, ResponsesTab, ResponseDetailDrawer
        ├── lib/                      # api.ts, logic.ts, theme-utils.ts
        └── types/                    # form.ts, response.ts
```

---

## Database Schema (SQLite)

Nine normalized Django models in [`backend/forms_app/models.py`](./backend/forms_app/models.py):

```mermaid
erDiagram
    ThemePreset ||--o{ Form : "optional preset"
    Form ||--o{ Question : "has ordered"
    Form ||--o{ EndingScreen : "has endings"
    Form ||--o{ LogicRule : "has rules"
    Form ||--o{ FormSession : "tracks visits"
    Form ||--o{ Response : "collects"
    Form ||--o{ UploadedFile : "stores files"
    Question ||--o{ LogicRule : "source/target"
    EndingScreen ||--o{ LogicRule : "branches to"
    FormSession ||--o| Response : "completes into"
    Response ||--o{ ResponseAnswer : "contains answers"
    Question ||--o{ ResponseAnswer : "answers"
    Question ||--o{ UploadedFile : "uploads for"
```

1. **`ThemePreset`**: Reusable gallery presets (`slug`, `name`, `swatch_color`, `config` JSON).
2. **`Form`**: `id` (UUID), `title`, unique `slug`, `status` (`draft`/`published`), `welcome_screen` JSON, `theme` JSON, `settings` JSON, timestamps.
3. **`Question`**: Ordered (`order`), `type` (10 types), `title`, `description`, `required`, type-specific `settings` JSON.
4. **`EndingScreen`**: Custom thank-you/ending screens (`is_default`, `show_confetti`, optional `button_text` & `button_url`).
5. **`LogicRule`**: Conditional jumps (`source_question`, `condition_operator`, `condition_value`, `target_type`, `target_question`, `target_ending`, `priority`).
6. **`FormSession`**: Partial-response tracking (`session_token`, `is_preview`, `has_started`, `partial_answers` JSON, `visited_question_ids` JSON, `last_question`, `is_completed`, `duration_seconds`, `device_type`).
7. **`Response`**: Persisted submissions (`form`, `session`, `ending`, `is_test`, `duration_seconds`, `device_type`, `metadata`, `submitted_at`).
8. **`ResponseAnswer`**: Stores `value_json`, `value_text`, and snapshots (`question_title_snapshot`, `question_type_snapshot`) so historical answers stay readable even after edits.
9. **`UploadedFile`**: Uploaded file metadata & path under `backend/media/uploads/`.

---

## API Overview

| Group | Method & Endpoint | Description |
|---|---|---|
| **Health & Themes** | `GET /api/health/` | Health & SQLite connectivity check |
| | `GET /api/themes/` | List all 9 seeded Typeform theme presets |
| **Forms CRUD** | `GET /api/forms/`, `POST /api/forms/` | List creator forms (`?search=`, `?status=`, `?sort=`) or create with default question & ending |
| | `GET/PATCH/DELETE /api/forms/<id>/` | Retrieve full form tree, auto-save edits, or delete form |
| | `POST /api/forms/<id>/duplicate/` | Deep-clone form, questions, endings, and logic rules |
| | `POST /api/forms/<id>/publish/` | Toggle `published` / `draft` status |
| **Questions / Endings / Logic** | `POST /api/forms/<id>/questions/`, `PATCH/DELETE .../questions/<qid>/` | Create, update, or delete questions |
| | `POST .../questions/reorder/`, `POST .../questions/<qid>/duplicate/` | Persist drag-and-drop order or clone question |
| | `POST /api/forms/<id>/endings/`, `PATCH/DELETE .../endings/<eid>/` | Manage multiple ending screens (guards deleting last ending) |
| | `POST /api/forms/<id>/logic-rules/`, `PATCH/DELETE .../logic-rules/<rid>/` | Create/update/delete conditional branching rules |
| **Public Respondent Flow** | `GET /api/public/forms/<slug>/` | Fetch published form definition (zero auth required; 404 on drafts) |
| | `POST/PATCH /api/public/forms/<slug>/sessions/` | Track views, starts, visited path, and partial answers |
| | `POST /api/public/forms/<slug>/upload/` | Validate & store respondent file attachment (`?preview=1` supported) |
| | `POST /api/public/forms/<slug>/submit/` | Validate all visited/provided answers, evaluate ending, persist `Response` |
| | `POST /api/forms/<id>/preview-submit/` | Test submission from builder preview (`is_test=True`) |
| | `GET /api/files/<file_id>/download/` | Download or inline-preview uploaded files |
| **Results & Export** | `GET /api/forms/<id>/responses/`, `GET/DELETE .../responses/<rid>/` | List/search responses (`?include_test=`) & inspect/delete individual submission |
| | `POST /api/forms/<id>/responses/generate-test/` | Generate realistic synthetic response following logic rules |
| | `GET /api/forms/<id>/analytics/` | Performance KPIs, drop-off funnel, and per-question summary stats (`?include_test=`) |
| | `GET /api/forms/<id>/responses/export/` | Stream UTF-8 CSV download (`?include_test=`) |

---

## Local Setup Instructions

### 1. Backend (Django + SQLite)
**Windows PowerShell:**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 8000
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 8000
```
*(A migrated and seeded `backend/db.sqlite3` is included; `seed_demo` is idempotent and seeds 9 theme presets plus published/draft forms with existing responses.)*

### 2. Frontend (Next.js)
```bash
cd frontend
npm install
# Optional: create .env.local with NEXT_PUBLIC_API_URL=http://localhost:8000/api
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** (Workspace: `/workspace`, Public Demo Form: `/f/saas-onboarding-lead-qualification` or `/f/product-feedback-nps-survey`).

---

## Running Verification Checks

### Backend Unit & Integration Tests
```powershell
cd backend
.\.venv\Scripts\python.exe manage.py test -v 2
```

### Frontend Lint, Typecheck & Production Build
```powershell
cd frontend
npm run lint
npx tsc --noEmit
npm run build
```

---

## Publishing to GitHub & Cloud Deployment

1. **Create a public GitHub repository and push this monorepo** (`frontend/`, `backend/`, `docs/`, `README.md`):
   ```bash
   git init
   git add .
   git commit -m "feat: fullstack Typeform clone with Next.js, Django, SQLite & subagent docs"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
   *(Optional: create the 12 bot-assigned issues from `docs/GITHUB_ISSUES.md` via `gh issue create`.)*

2. **Deploy Backend (`backend/`) to Render** (config included in [`render.yaml`](./render.yaml) & [`backend/Dockerfile`](./backend/Dockerfile)):
   - Root directory: `backend`
   - Build command: `pip install -r requirements.txt gunicorn && python manage.py migrate && python manage.py seed_demo`
   - Start command: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`
   - Env vars: `DJANGO_DEBUG=False`, `DJANGO_ALLOWED_HOSTS=*`, `CORS_ALLOW_ALL_ORIGINS=True`

3. **Deploy Frontend (`frontend/`) to Vercel**:
   - Root directory: `frontend`
   - Framework preset: **Next.js**
   - Environment variable: `NEXT_PUBLIC_API_URL=https://<your-render-backend>.onrender.com/api`

---

## Assumptions Made
- **Creator Auth**: Simplified to a single default logged-in creator (`Bhumika` / `My workspace`) per assignment scope; public `/f/<slug>` respondent flows require zero authentication.
- **File Storage**: Stored locally under `backend/media/uploads/` for zero-config SQLite evaluation with executable file extension blocking.
- **Multi-Workspace Switching**: Additional workspaces in `WorkspaceShell` persist in browser `localStorage` (`tf_workspaces_v1`) alongside SQLite-backed form definitions.
