# Typeform Builder Fullstack Clone — Architecture & Technical Specification

> **Authoritative Blueprint** for all engineering bots (`bot:architect`, `bot:backend`, `bot:builder-ui`, `bot:respondent-flow`, `bot:qa-docs`).
> Every database column, REST endpoint, JSON payload, TypeScript interface, route, and UI token in this document is the single source of truth.

---

## 1. Monorepo Structure

```text
Typefont_clone/
├── README.md                        # Setup, architecture overview, feature checklist, test commands
├── docs/
│   ├── ARCHITECTURE.md              # This file (System, DB, API, TS Contracts, UI Tokens)
│   └── GITHUB_ISSUES.md             # 12 scoped engineering issues + automated creation script
├── backend/                         # Python Django + DRF + SQLite
│   ├── manage.py
│   ├── requirements.txt
│   ├── db.sqlite3                   # Created via migrations (gitignored or seeded via command)
│   ├── media/
│   │   └── uploads/                 # Stored respondent file uploads
│   ├── config/
│   │   ├── settings.py              # CORS, DRF, MEDIA_ROOT, SQLite, static
│   │   ├── urls.py                  # Root URL routing (/api/*, /media/*)
│   │   └── wsgi.py
│   └── forms_app/
│       ├── models.py                # Normalized SQLite schema
│       ├── serializers.py           # DRF input/output serializers
│       ├── views.py                 # Creator, Public Respondent, Analytics, Export, Upload views
│       ├── logic_engine.py          # Server-side LogicRule & path validation helpers
│       ├── services.py              # CSV export, test response generator, analytics aggregation
│       ├── urls.py                  # App-level REST endpoints
│       ├── admin.py
│       ├── management/
│       │   └── commands/
│       │       └── seed_demo.py     # Seeds ThemePresets + sample Typeform forms & responses
│       └── tests/
│           ├── test_forms_api.py
│           ├── test_logic_and_submit.py
│           ├── test_analytics_and_export.py
│           └── test_file_upload.py
└── frontend/                        # Next.js App Router + TypeScript + Tailwind CSS
    ├── package.json
    ├── tsconfig.json
    ├── next.config.ts               # Rewrites /media/* or API proxy config if needed
    ├── tailwind.config.ts
    └── src/
        ├── app/                     # Next.js App Router pages
        ├── components/              # Workspace, Builder, Respondent, Results, Shared UI
        ├── lib/                     # API client, logic evaluator, theme presets, keyboard hooks
        ├── types/                   # Exact TypeScript interfaces matching DRF serializers
        └── styles/                  # Global styles, Typeform CSS variables, animations
```

---

## 2. System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Next.js App Router Frontend (localhost:3000)"]
        WS["Creator Workspace (/)"]
        BD["Form Builder (/forms/[id]/edit)\nContent | Workflow | Connect | Share"]
        RS["Results Dashboard (/forms/[id]/results)\nPerformance | Summary | Responses"]
        PV["Preview Mode (/preview/[id])"]
        RP["Public Respondent Flow (/f/[slug])"]
        API_CLIENT["Typed API Client (src/lib/api.ts)"]
        LOGIC_TS["Client Logic Evaluator (src/lib/logic.ts)"]
        THEME_CTX["Workspace Dark Mode & Form Theme Engine"]
    end

    subgraph Backend["Django + DRF Backend (localhost:8000/api)"]
        URLS["DRF URL Router"]
        CREATOR_VIEWS["Creator Views\n(Form CRUD, Questions, Endings, Logic, Theme, Test Data)"]
        PUBLIC_VIEWS["Public Respondent Views\n(Fetch Published Form, Sessions, Upload, Submit)"]
        ANALYTICS_VIEWS["Analytics & Export Views\n(Funnel Metrics, Summary Stats, CSV Stream)"]
        LOGIC_PY["Server Logic & Validation Engine"]
        MEDIA["Local File Storage\n(backend/media/uploads/)"]
        SQLITE[("SQLite DB\n(backend/db.sqlite3)")]
    end

    WS & BD & RS & PV & RP --> API_CLIENT
    BD & RP --> LOGIC_TS
    WS & BD & RS --> THEME_CTX
    API_CLIENT -- "REST JSON + multipart/form-data\n(CORS enabled)" --> URLS
    URLS --> CREATOR_VIEWS & PUBLIC_VIEWS & ANALYTICS_VIEWS
    PUBLIC_VIEWS --> LOGIC_PY
    PUBLIC_VIEWS --> MEDIA
    CREATOR_VIEWS & PUBLIC_VIEWS & ANALYTICS_VIEWS --> SQLITE
```

---

## 3. Database Schema (Django + SQLite)

All primary keys use `UUIDField(primary_key=True, default=uuid.uuid4, editable=False)` unless noted. Timestamps use `auto_now_add=True` / `auto_now=True` in UTC.

### 3.1 Entity-Relationship Diagram

```mermaid
erDiagram
    ThemePreset ||--o{ Form : "optional preset reference"
    Form ||--o{ Question : "has ordered"
    Form ||--o{ EndingScreen : "has ordered"
    Form ||--o{ LogicRule : "owns"
    Question ||--o{ LogicRule : "source_question"
    Question ||--o{ LogicRule : "target_question"
    EndingScreen ||--o{ LogicRule : "target_ending"
    Form ||--o{ FormSession : "tracks visits/partials"
    Form ||--o{ Response : "collects"
    FormSession ||--o| Response : "converts to"
    Response ||--o{ ResponseAnswer : "contains"
    Question ||--o{ ResponseAnswer : "answered by"
    Form ||--o{ UploadedFile : "stores"
```

### 3.2 Exact Table Specifications

#### 1. `forms_app_themepreset` (`ThemePreset`)
Stores reusable built-in and custom theme presets.

| Column | Django Field Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `UUIDField` | `PK` | Auto UUID |
| `name` | `CharField(max_length=80)` | `unique=True` | e.g. `"Pearl white"`, `"Classic blue"`, `"Inky black"` |
| `slug` | `SlugField(max_length=80)` | `unique=True` | e.g. `"pearl-white"` |
| `is_system` | `BooleanField` | `default=True` | True for seeded Typeform presets |
| `swatch_color` | `CharField(max_length=20)` | `default="#FFFFFF"` | Primary swatch hex in picker |
| `config` | `JSONField` | `default=dict` | Exact `ThemeConfig` JSON object (see Section 4.1) |
| `created_at` | `DateTimeField` | `auto_now_add=True` | |

#### 2. `forms_app_form` (`Form`)
Root entity for a Typeform.

| Column | Django Field Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `UUIDField` | `PK` | Auto UUID |
| `title` | `CharField(max_length=255)` | `default="My new form"` | Displayed in Workspace & Header |
| `slug` | `SlugField(max_length=120)` | `unique=True, db_index=True` | Public URL `/f/<slug>` |
| `description` | `TextField` | `blank=True, default=""` | Optional internal creator description |
| `status` | `CharField(max_length=20)` | `choices=["draft","published"], default="draft", db_index=True` | Published status |
| `workspace_name` | `CharField(max_length=100)` | `default="My workspace"` | Simplified creator workspace |
| `welcome_screen` | `JSONField` | `default=default_welcome_screen` | `{ enabled, title, description, button_text, image_url, show_time_to_complete }` |
| `theme` | `JSONField` | `default=default_theme_config` | Full `ThemeConfig` JSON stored directly on form |
| `theme_preset` | `ForeignKey(ThemePreset)` | `null=True, blank=True, on_delete=SET_NULL` | Optional preset reference |
| `settings` | `JSONField` | `default=default_form_settings` | `{ show_progress_bar, show_question_numbers, show_powered_by, allow_keyboard_nav }` |
| `published_at` | `DateTimeField` | `null=True, blank=True` | Set when published |
| `created_at` | `DateTimeField` | `auto_now_add=True` | |
| `updated_at` | `DateTimeField` | `auto_now=True, db_index=True` | Updated on any child edit too |

#### 3. `forms_app_question` (`Question`)
Ordered question blocks belonging to a `Form`.

| Column | Django Field Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `UUIDField` | `PK` | Auto UUID |
| `form` | `ForeignKey(Form)` | `on_delete=CASCADE, related_name="questions"` | Parent form |
| `type` | `CharField(max_length=32)` | `choices=QUESTION_TYPES` | `short_text`, `long_text`, `multiple_choice`, `dropdown`, `email`, `number`, `yes_no`, `rating`, `file_upload`, `payment` |
| `title` | `CharField(max_length=500)` | `default="Your question here"` | Question prompt |
| `description` | `TextField` | `blank=True, default=""` | Help text below title |
| `required` | `BooleanField` | `default=False` | Mandatory validation flag |
| `order` | `PositiveIntegerField` | `default=0, db_index=True` | 0-indexed contiguous order |
| `settings` | `JSONField` | `default=dict` | Type-specific config (`placeholder`, `choices`, `allow_multiple`, `min`, `max`, `max_rating`, `shape`, `max_size_mb`, `allowed_extensions`, `is_mocked`) |
| `created_at` | `DateTimeField` | `auto_now_add=True` | |
| `updated_at` | `DateTimeField` | `auto_now=True` | |

- **Constraints / Indexes**: `ordering = ["order", "created_at"]`, `Index(fields=["form", "order"])`.

#### 4. `forms_app_endingscreen` (`EndingScreen`)
One or more thank-you/ending screens per form. Every form gets 1 default `EndingScreen` on creation.

| Column | Django Field Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `UUIDField` | `PK` | Auto UUID |
| `form` | `ForeignKey(Form)` | `on_delete=CASCADE, related_name="endings"` | Parent form |
| `order` | `PositiveIntegerField` | `default=0` | Display order (`Ending A`, `Ending B`) |
| `title` | `CharField(max_length=255)` | `default="Thank you!"` | Headline |
| `description` | `TextField` | `blank=True, default="Your response has been recorded."` | Subtext |
| `button_text` | `CharField(max_length=80)` | `blank=True, default="Submit another response"` | CTA label |
| `button_url` | `URLField(max_length=500)` | `blank=True, default=""` | Optional redirect URL; if empty, resets/restarts |
| `show_confetti` | `BooleanField` | `default=False` | Optional celebratory animation |
| `is_default` | `BooleanField` | `default=False` | Fallback ending when no logic rule overrides |
| `created_at` | `DateTimeField` | `auto_now_add=True` | |

- **Constraints**: `ordering = ["order", "created_at"]`.

#### 5. `forms_app_logicrule` (`LogicRule`)
Conditional branching rules evaluated after a `source_question` is answered.

| Column | Django Field Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `UUIDField` | `PK` | Auto UUID |
| `form` | `ForeignKey(Form)` | `on_delete=CASCADE, related_name="logic_rules"` | Parent form |
| `source_question` | `ForeignKey(Question)` | `on_delete=CASCADE, related_name="outgoing_rules"` | Evaluated when leaving this question |
| `condition_operator` | `CharField(max_length=24)` | `choices=LOGIC_OPERATORS` | `equals`, `not_equals`, `contains`, `gt`, `lt`, `is_answered` |
| `condition_value` | `JSONField` | `null=True, blank=True` | Comparison target (string, number, boolean, or null for `is_answered`) |
| `target_type` | `CharField(max_length=16)` | `choices=["question","ending"], default="question"` | Branch destination type |
| `target_question` | `ForeignKey(Question)` | `null=True, blank=True, on_delete=CASCADE, related_name="incoming_rules"` | Required when `target_type == "question"` |
| `target_ending` | `ForeignKey(EndingScreen)` | `null=True, blank=True, on_delete=CASCADE, related_name="incoming_rules"` | Required when `target_type == "ending"` |
| `priority` | `PositiveIntegerField` | `default=0` | Lower integer evaluates first for a given `source_question` |
| `created_at` | `DateTimeField` | `auto_now_add=True` | |

- **Constraints**: `ordering = ["source_question__order", "priority", "created_at"]`, `Index(fields=["form", "source_question", "priority"])`.

#### 6. `forms_app_formsession` (`FormSession`)
Tracks respondent views, starts, incremental partial answers, and drop-off points.

| Column | Django Field Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `UUIDField` | `PK` | Auto UUID |
| `form` | `ForeignKey(Form)` | `on_delete=CASCADE, related_name="sessions"` | Parent form |
| `session_token` | `CharField(max_length=64)` | `unique=True, db_index=True` | Client-generated UUID/token |
| `is_preview` | `BooleanField` | `default=False, db_index=True` | Excludes creator previews from public analytics by default |
| `has_started` | `BooleanField` | `default=False, db_index=True` | True once respondent starts answering |
| `is_completed` | `BooleanField` | `default=False, db_index=True` | True upon final submission |
| `partial_answers` | `JSONField` | `default=dict` | Map `{ "<question_uuid>": <value> }` saved incrementally |
| `visited_question_ids` | `JSONField` | `default=list` | Ordered list of visited question UUID strings |
| `last_question` | `ForeignKey(Question)` | `null=True, blank=True, on_delete=SET_NULL` | Last question viewed/interacted with (drop-off tracking) |
| `device_type` | `CharField(max_length=16)` | `choices=["desktop","mobile","tablet"], default="desktop"` | Derived from User-Agent or client hint |
| `duration_seconds` | `PositiveIntegerField` | `default=0` | Elapsed active time |
| `viewed_at` | `DateTimeField` | `auto_now_add=True, db_index=True` | Landed on form |
| `started_at` | `DateTimeField` | `null=True, blank=True` | First interaction |
| `completed_at` | `DateTimeField` | `null=True, blank=True` | Final submit |
| `updated_at` | `DateTimeField` | `auto_now=True` | |

#### 7. `forms_app_response` (`Response`)
Completed submission record.

| Column | Django Field Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `UUIDField` | `PK` | Auto UUID |
| `form` | `ForeignKey(Form)` | `on_delete=CASCADE, related_name="responses"` | Parent form |
| `session` | `OneToOneField(FormSession)` | `null=True, blank=True, on_delete=SET_NULL, related_name="response"` | Linked session |
| `ending` | `ForeignKey(EndingScreen)` | `null=True, blank=True, on_delete=SET_NULL` | Ending screen shown |
| `is_test` | `BooleanField` | `default=False, db_index=True` | True for `Generate test response` |
| `duration_seconds` | `PositiveIntegerField` | `default=0` | Completion duration |
| `device_type` | `CharField(max_length=16)` | `default="desktop"` | `desktop` \| `mobile` \| `tablet` |
| `metadata` | `JSONField` | `default=dict` | `{ user_agent, visited_question_ids }` |
| `submitted_at` | `DateTimeField` | `auto_now_add=True, db_index=True` | Submission timestamp |

- **Constraints**: `ordering = ["-submitted_at"]`.

#### 8. `forms_app_responseanswer` (`ResponseAnswer`)
Normalized per-question answer belonging to a `Response`.

| Column | Django Field Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `UUIDField` | `PK` | Auto UUID |
| `response` | `ForeignKey(Response)` | `on_delete=CASCADE, related_name="answers"` | Parent response |
| `question` | `ForeignKey(Question)` | `null=True, on_delete=SET_NULL, related_name="answers"` | Preserves history if question deleted |
| `question_title_snapshot` | `CharField(max_length=500)` | `default=""` | Snapshot of question title at submit time |
| `question_type_snapshot` | `CharField(max_length=32)` | `default=""` | Snapshot of question type |
| `value_text` | `TextField` | `blank=True, default=""` | Canonical plain-text value for CSV & table display |
| `value_json` | `JSONField` | `null=True, blank=True` | Typed JSON value (`str`, `int/float`, `bool`, `list[str]`, `UploadedFileRef`) |
| `created_at` | `DateTimeField` | `auto_now_add=True` | |

- **Constraints**: `Index(fields=["response", "question"])`.

#### 9. `forms_app_uploadedfile` (`UploadedFile`)
Metadata for respondent `file_upload` submissions stored under `backend/media/uploads/`.

| Column | Django Field Type | Constraints / Default | Notes |
|---|---|---|---|
| `id` | `UUIDField` | `PK` | Auto UUID |
| `form` | `ForeignKey(Form)` | `on_delete=CASCADE, related_name="uploaded_files"` | Parent form |
| `question` | `ForeignKey(Question)` | `null=True, on_delete=SET_NULL` | Source question |
| `file` | `FileField(upload_to=upload_path)` | `max_length=500` | Stored at `uploads/<form_id>/<uuid>_<filename>` |
| `original_filename` | `CharField(max_length=255)` | | Sanitized original filename |
| `content_type` | `CharField(max_length=120)` | `default="application/octet-stream"` | MIME type |
| `size_bytes` | `PositiveBigIntegerField` | `default=0` | File size in bytes |
| `created_at` | `DateTimeField` | `auto_now_add=True` | |

---

## 4. Shared JSON Sub-Schemas (Backend & Frontend Contract)

### 4.1 `ThemeConfig`
```json
{
  "name": "Pearl white",
  "background_color": "#FFFFFF",
  "background_gradient": "",
  "background_image_url": "",
  "question_color": "#262627",
  "answer_color": "#0445AF",
  "button_color": "#0445AF",
  "button_text_color": "#FFFFFF",
  "font_family": "Inter",
  "button_radius": "4px",
  "alignment": "left",
  "size": "md"
}
```
- `font_family` enum: `"Inter" | "DM Sans" | "Georgia" | "Playfair Display" | "Roboto Mono"`
- `button_radius` enum: `"0px" | "4px" | "8px" | "9999px"`
- `alignment` enum: `"left" | "center"`
- `size` enum: `"sm" | "md" | "lg"`

### 4.2 `WelcomeScreenConfig`
```json
{
  "enabled": true,
  "title": "Hey there! Got 2 minutes?",
  "description": "We'd love to hear your honest feedback.",
  "button_text": "Start",
  "image_url": "",
  "show_time_to_complete": true
}
```

### 4.3 `FormSettingsConfig`
```json
{
  "show_progress_bar": true,
  "show_question_numbers": true,
  "show_powered_by": true,
  "allow_keyboard_nav": true
}
```

### 4.4 `QuestionSettings` (by `Question.type`)
| `type` | `settings` JSON Shape | Canonical `value_json` / `value_text` |
|---|---|---|
| `short_text` | `{ "placeholder": "Type your answer here...", "max_length": 255 }` | `string` / `string` |
| `long_text` | `{ "placeholder": "Type your answer here...", "max_length": 2000 }` | `string` / `string` |
| `email` | `{ "placeholder": "name@example.com" }` | `string` / `string` |
| `number` | `{ "placeholder": "Type a number...", "min": null, "max": null, "step": 1 }` | `number` / `str(number)` |
| `multiple_choice` | `{ "choices": [{ "id": "c1", "label": "Option A" }], "allow_multiple": false, "randomize": false, "allow_other": false }` | Single: `string`; Multi: `string[]` / `"Option A, Option B"` |
| `dropdown` | `{ "placeholder": "Type or select an option", "choices": [{ "id": "c1", "label": "Option A" }] }` | `string` / `string` |
| `yes_no` | `{ "yes_label": "Yes", "no_label": "No" }` | `boolean` / `"Yes"` or `"No"` |
| `rating` | `{ "max_rating": 5, "shape": "star" }` (`shape`: `"star" \| "heart" \| "thumb"`) | `number` (`1..max_rating`) / `"4 / 5"` |
| `file_upload` | `{ "max_size_mb": 10, "allowed_extensions": ["pdf","png","jpg","jpeg","docx","txt"] }` | `{ "file_id": "uuid", "filename": "cv.pdf", "content_type": "application/pdf", "size_bytes": 12400, "download_url": "/api/files/<uuid>/download/" }` / `"cv.pdf"` |
| `payment` *(Mocked)* | `{ "amount": 25, "currency": "USD", "is_mocked": true }` | Skipped / non-blocking Coming Soon card |

---

## 5. Complete REST API Contract (`/api/...`)

Base URL in local dev: `http://localhost:8000/api` (configured via `NEXT_PUBLIC_API_URL` in frontend).
All error responses return standard DRF JSON: `{ "detail": "Human-readable error", "errors": { "<field>": ["message"] } }`.

### 5.1 Health & Theme Presets
| Method | Endpoint | Purpose | Response (`200`) |
|---|---|---|---|
| `GET` | `/api/health/` | Service & SQLite healthcheck | `{ "status": "ok", "database": "sqlite", "timestamp": "ISO8601" }` |
| `GET` | `/api/themes/` | List all `ThemePreset` rows | `ThemePreset[]` |

### 5.2 Creator Form CRUD
| Method | Endpoint | Purpose | Request Body | Response |
|---|---|---|---|---|
| `GET` | `/api/forms/` | List forms (`?search=&status=&sort=updated_at\|title\|responses`) | — | `FormSummary[]` |
| `POST` | `/api/forms/` | Create new form (auto-creates 1 default question & 1 default ending) | `{ "title"?: string, "description"?: string }` | `201 Created`: `FormDetail` |
| `GET` | `/api/forms/<uuid:id>/` | Fetch full form with ordered `questions`, `endings`, `logic_rules` | — | `200 OK`: `FormDetail` |
| `PATCH` | `/api/forms/<uuid:id>/` | Update form `title`, `slug`, `description`, `welcome_screen`, `theme`, `theme_preset_id`, `settings` | Partial `FormUpdatePayload` | `200 OK`: `FormDetail` |
| `DELETE` | `/api/forms/<uuid:id>/` | Delete form and cascade children | — | `204 No Content` |
| `POST` | `/api/forms/<uuid:id>/duplicate/` | Deep-clone form, questions, endings, and remapped logic rules as new `draft` | — | `201 Created`: `FormDetail` |
| `POST` | `/api/forms/<uuid:id>/publish/` | Toggle/set status to `published` (body `{ "status": "published" \| "draft" }`, defaults to `"published"`) | `{ "status"?: "published" \| "draft" }` | `200 OK`: `FormDetail` |

### 5.3 Question Management
| Method | Endpoint | Purpose | Request Body | Response |
|---|---|---|---|---|
| `POST` | `/api/forms/<uuid:form_id>/questions/` | Add question (at `order` or appended to end; auto-populates type defaults) | `{ "type": QuestionType, "title"?: string, "description"?: string, "required"?: bool, "order"?: number, "settings"?: object }` | `201 Created`: `Question` |
| `PATCH` | `/api/forms/<uuid:form_id>/questions/<uuid:question_id>/` | Update question fields/settings | Partial `Question` | `200 OK`: `Question` |
| `DELETE` | `/api/forms/<uuid:form_id>/questions/<uuid:question_id>/` | Delete question and normalize remaining `order` indices | — | `204 No Content` |
| `POST` | `/api/forms/<uuid:form_id>/questions/<uuid:question_id>/duplicate/` | Clone question immediately after original (`order + 1`) | — | `201 Created`: `Question` |
| `POST` | `/api/forms/<uuid:form_id>/questions/reorder/` | Persist drag-and-drop order | `{ "question_ids": ["uuid1", "uuid2", ...] }` | `200 OK`: `Question[]` |

### 5.4 Ending Screens & Logic Rules
| Method | Endpoint | Purpose | Request Body | Response |
|---|---|---|---|---|
| `POST` | `/api/forms/<uuid:form_id>/endings/` | Create ending screen | `{ "title"?: string, "description"?: string, "button_text"?: string, "button_url"?: string, "show_confetti"?: bool }` | `201 Created`: `EndingScreen` |
| `PATCH` | `/api/forms/<uuid:form_id>/endings/<uuid:ending_id>/` | Update ending screen | Partial `EndingScreen` | `200 OK`: `EndingScreen` |
| `DELETE` | `/api/forms/<uuid:form_id>/endings/<uuid:ending_id>/` | Delete ending (forbidden `400` if it is the last remaining ending) | — | `204 No Content` |
| `POST` | `/api/forms/<uuid:form_id>/logic-rules/` | Create logic jump rule | `LogicRuleCreatePayload` | `201 Created`: `LogicRule` |
| `PATCH` | `/api/forms/<uuid:form_id>/logic-rules/<uuid:rule_id>/` | Update logic jump rule | Partial `LogicRuleCreatePayload` | `200 OK`: `LogicRule` |
| `DELETE` | `/api/forms/<uuid:form_id>/logic-rules/<uuid:rule_id>/` | Delete logic jump rule | — | `204 No Content` |

### 5.5 Public Respondent & File Upload Endpoints (No Auth Required)
| Method | Endpoint | Purpose | Request Body | Response |
|---|---|---|---|---|
| `GET` | `/api/public/forms/<slug:slug>/` | Fetch published form for respondent (`404` if `draft`, unless creator calls `/api/forms/<id>/` for preview) | — | `200 OK`: `PublicFormDetail` |
| `POST` | `/api/public/forms/<slug:slug>/sessions/` | Record form View & initialize `FormSession` | `{ "session_token"?: string, "is_preview"?: bool, "device_type"?: "desktop"\|"mobile"\|"tablet" }` | `201 Created`: `{ "session_token": string, "viewed_at": string }` |
| `PATCH` | `/api/public/forms/<slug:slug>/sessions/<str:token>/` | Save partial answers, `has_started`, `last_question_id`, `visited_question_ids`, `duration_seconds` | `SessionProgressPayload` | `200 OK`: `{ "session_token": string, "has_started": bool, "updated_at": string }` |
| `POST` | `/api/public/forms/<slug:slug>/upload/` | Upload file for `file_upload` question (`multipart/form-data`: `file`, `question_id`) | FormData | `201 Created`: `UploadedFileRef` |
| `GET` | `/api/files/<uuid:file_id>/download/` | Stream/download uploaded file (`?inline=1` for preview) | — | File stream |
| `POST` | `/api/public/forms/<slug:slug>/submit/` | Validate answers along visited path & persist `Response` + `ResponseAnswer`s | `SubmitResponsePayload` | `201 Created`: `{ "response_id": "uuid", "submitted_at": "ISO8601", "ending": EndingScreen }` |

> **Preview Submit Support**: Creator Preview (`/preview/[id]`) may pass `?preview=1` to `POST /api/public/forms/<slug>/submit/` (or validate against draft form ID via `POST /api/forms/<id>/preview-submit/` which validates and returns the ending without polluting production analytics unless desired, or marks `is_preview=True`). Let's support `POST /api/forms/<uuid:id>/preview-submit/` so draft forms can be tested end-to-end without publishing!

### 5.6 Results, Analytics, Test Data & CSV Export
| Method | Endpoint | Purpose | Response |
|---|---|---|---|
| `GET` | `/api/forms/<uuid:form_id>/responses/` | Paginated/filtered responses (`?search=&include_test=true\|false&limit=50&offset=0`) | `{ "count": number, "results": ResponseListItem[] }` |
| `GET` | `/api/forms/<uuid:form_id>/responses/<uuid:response_id>/` | Full individual response with all `answers` | `ResponseDetail` |
| `DELETE` | `/api/forms/<uuid:form_id>/responses/<uuid:response_id>/` | Delete a single response | `204 No Content` |
| `POST` | `/api/forms/<uuid:form_id>/responses/generate-test/` | Generate 1 realistic synthetic response (`is_test=True`) respecting current questions & logic rules | `201 Created`: `ResponseDetail` |
| `GET` | `/api/forms/<uuid:form_id>/analytics/` | `Form performance` + `Response summary` aggregated metrics & drop-off funnel | `FormAnalytics` |
| `GET` | `/api/forms/<uuid:form_id>/responses/export/` | Download UTF-8 CSV (`Content-Disposition: attachment; filename="<slug>-responses.csv"`) | `text/csv` |

### 5.7 Exact JSON Payload Shapes (Critical Examples)

#### `FormSummary` (`GET /api/forms/`)
```json
{
  "id": "b7b2f8c2-9012-4a8e-a123-112233445566",
  "title": "Customer Onboarding Survey",
  "slug": "customer-onboarding-survey",
  "status": "published",
  "question_count": 6,
  "response_count": 14,
  "completed_count": 14,
  "view_count": 25,
  "completion_rate": 77.8,
  "theme_swatch": "#026451",
  "updated_at": "2026-12-12T06:00:00Z",
  "created_at": "2026-12-10T12:00:00Z"
}
```

#### `SubmitResponsePayload` (`POST /api/public/forms/<slug>/submit/`)
```json
{
  "session_token": "8d7a6c5b-4321-4e9a-9f11-223344556677",
  "duration_seconds": 42,
  "device_type": "desktop",
  "ending_id": "e1a2b3c4-0000-4000-8000-000000000001",
  "visited_question_ids": [
    "q1-uuid",
    "q2-uuid",
    "q4-uuid"
  ],
  "answers": [
    { "question_id": "q1-uuid", "value": "Ada Lovelace" },
    { "question_id": "q2-uuid", "value": "ada@analytical.org" },
    { "question_id": "q4-uuid", "value": 5 }
  ]
}
```

#### `FormAnalytics` (`GET /api/forms/<id>/analytics/`)
```json
{
  "performance": {
    "views": 120,
    "starts": 95,
    "submissions": 72,
    "test_submissions": 3,
    "completion_rate": 75.8,
    "avg_duration_seconds": 64
  },
  "funnel": [
    {
      "question_id": "q1-uuid",
      "order": 0,
      "title": "What is your name?",
      "type": "short_text",
      "reached_count": 95,
      "answered_count": 92,
      "dropoff_count": 5,
      "dropoff_rate": 5.3
    }
  ],
  "question_summaries": [
    {
      "question_id": "q4-uuid",
      "order": 3,
      "title": "How would you rate our onboarding?",
      "type": "rating",
      "total_answers": 72,
      "average": 4.4,
      "distribution": [
        { "label": "1", "count": 2, "percentage": 2.8 },
        { "label": "2", "count": 3, "percentage": 4.2 },
        { "label": "3", "count": 8, "percentage": 11.1 },
        { "label": "4", "count": 20, "percentage": 27.8 },
        { "label": "5", "count": 39, "percentage": 54.2 }
      ],
      "recent_values": []
    }
  ]
}
```

---

## 6. TypeScript Data Contracts (`frontend/src/types/`)

All frontend modules MUST import from `src/types/form.ts` and `src/types/response.ts` using these exact field names.

### 6.1 `frontend/src/types/form.ts`
```typescript
export type FormStatus = "draft" | "published";

export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "number"
  | "yes_no"
  | "rating"
  | "file_upload"
  | "payment";

export type LogicOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "gt"
  | "lt"
  | "is_answered";

export type LogicTargetType = "question" | "ending";

export interface ChoiceOption {
  id: string;
  label: string;
}

export interface QuestionSettings {
  placeholder?: string;
  max_length?: number;
  choices?: ChoiceOption[];
  allow_multiple?: boolean;
  randomize?: boolean;
  allow_other?: boolean;
  min?: number | null;
  max?: number | null;
  step?: number;
  max_rating?: number;
  shape?: "star" | "heart" | "thumb";
  yes_label?: string;
  no_label?: string;
  max_size_mb?: number;
  allowed_extensions?: string[];
  amount?: number;
  currency?: string;
  is_mocked?: boolean;
}

export interface Question {
  id: string;
  form: string;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  order: number;
  settings: QuestionSettings;
  created_at: string;
  updated_at: string;
}

export interface WelcomeScreenConfig {
  enabled: boolean;
  title: string;
  description: string;
  button_text: string;
  image_url: string;
  show_time_to_complete: boolean;
}

export interface ThemeConfig {
  name: string;
  background_color: string;
  background_gradient: string;
  background_image_url: string;
  question_color: string;
  answer_color: string;
  button_color: string;
  button_text_color: string;
  font_family: "Inter" | "DM Sans" | "Georgia" | "Playfair Display" | "Roboto Mono";
  button_radius: "0px" | "4px" | "8px" | "9999px";
  alignment: "left" | "center";
  size: "sm" | "md" | "lg";
}

export interface ThemePreset {
  id: string;
  name: string;
  slug: string;
  is_system: boolean;
  swatch_color: string;
  config: ThemeConfig;
}

export interface FormSettingsConfig {
  show_progress_bar: boolean;
  show_question_numbers: boolean;
  show_powered_by: boolean;
  allow_keyboard_nav: boolean;
}

export interface EndingScreen {
  id: string;
  form: string;
  order: number;
  title: string;
  description: string;
  button_text: string;
  button_url: string;
  show_confetti: boolean;
  is_default: boolean;
}

export interface LogicRule {
  id: string;
  form: string;
  source_question: string;
  condition_operator: LogicOperator;
  condition_value: string | number | boolean | null;
  target_type: LogicTargetType;
  target_question: string | null;
  target_ending: string | null;
  priority: number;
}

export interface FormSummary {
  id: string;
  title: string;
  slug: string;
  status: FormStatus;
  question_count: number;
  response_count: number;
  completed_count: number;
  view_count: number;
  completion_rate: number;
  theme_swatch: string;
  updated_at: string;
  created_at: string;
}

export interface FormDetail {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: FormStatus;
  workspace_name: string;
  welcome_screen: WelcomeScreenConfig;
  theme: ThemeConfig;
  theme_preset: string | null;
  settings: FormSettingsConfig;
  questions: Question[];
  endings: EndingScreen[];
  logic_rules: LogicRule[];
  published_at: string | null;
  created_at: string;
  updated_at: string;
}
```

### 6.2 `frontend/src/types/response.ts`
```typescript
import { EndingScreen, QuestionType } from "./form";

export interface UploadedFileRef {
  file_id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  download_url: string;
}

export type AnswerValue = string | number | boolean | string[] | UploadedFileRef | null;

export interface ResponseAnswerItem {
  id: string;
  question: string | null;
  question_title_snapshot: string;
  question_type_snapshot: QuestionType | string;
  value_text: string;
  value_json: AnswerValue;
}

export interface ResponseListItem {
  id: string;
  form: string;
  is_test: boolean;
  duration_seconds: number;
  device_type: "desktop" | "mobile" | "tablet";
  submitted_at: string;
  answers_preview: Record<string, string>;
  answers: ResponseAnswerItem[];
}

export interface ResponseDetail extends ResponseListItem {
  ending: EndingScreen | null;
  metadata: {
    user_agent?: string;
    visited_question_ids?: string[];
  };
}

export interface PerformanceMetrics {
  views: number;
  starts: number;
  submissions: number;
  test_submissions: number;
  completion_rate: number;
  avg_duration_seconds: number;
}

export interface QuestionFunnelItem {
  question_id: string;
  order: number;
  title: string;
  type: QuestionType;
  reached_count: number;
  answered_count: number;
  dropoff_count: number;
  dropoff_rate: number;
}

export interface DistributionBucket {
  label: string;
  count: number;
  percentage: number;
}

export interface QuestionSummaryItem {
  question_id: string;
  order: number;
  title: string;
  type: QuestionType;
  total_answers: number;
  average: number | null;
  distribution: DistributionBucket[];
  recent_values: string[];
}

export interface FormAnalytics {
  performance: PerformanceMetrics;
  funnel: QuestionFunnelItem[];
  question_summaries: QuestionSummaryItem[];
}
```

---

## 7. Logic Jump Evaluation Algorithm (Shared Client & Server Behavior)

1. Given `currentQuestionId`, `answerValue`, and ordered `logic_rules` for `source_question === currentQuestionId` (sorted by `priority ASC, created_at ASC`):
2. Evaluate each rule in order:
   - `is_answered`: true if `answerValue !== null && answerValue !== undefined && answerValue !== ""` (and for arrays `length > 0`).
   - `equals`:
     - If `answerValue` is array (`multiple_choice` multi-select), true if `String(condition_value)` is included in `answerValue`.
     - If `answerValue` is boolean (`yes_no`), compare normalized `"yes"`/`"no"` or `"true"`/`"false"`.
     - Otherwise case-insensitive trimmed string equality or numeric equality.
   - `not_equals`: logical negation of `equals` (only when answered).
   - `contains`: case-insensitive substring check on `String(answerValue)` or array item match.
   - `gt` / `lt`: parse both as `Number`; false if `NaN`.
3. **First matching rule wins**:
   - If `target_type === "ending"`, navigate to `target_ending` (or default ending if missing).
   - If `target_type === "question"` and `target_question` exists at an order index in `questions`, navigate to `target_question`.
4. **Fallback (no rule matched)**:
   - Advance to `questions[currentIndex + 1]`.
   - If `currentIndex === questions.length - 1`, navigate to the default `EndingScreen`.
5. **Back Navigation (`▲`)**:
   - Respondent flow maintains `historyStack: string[]` of visited question IDs (`["q1", "q3", ...]`).
   - Clicking `▲` or pressing `ArrowUp` pops the current question and returns to the exact previous question in `historyStack` (preserving branched paths and previously entered answers!).
   - Loop protection: track visited set per jump or cap transitions at `questions.length * 2` to prevent accidental infinite logic loops.

---

## 8. Frontend Route Map & Component Hierarchy (`frontend/src/`)

### 8.1 App Router Pages (`src/app/`)
| Route | Page File | Description |
|---|---|---|
| `/` | `src/app/page.tsx` | Creator Workspace (`My workspace`): search, status filter, sort, List/Grid toggle, `+ Create a new form`, form actions (Edit, Preview, Share, Duplicate, Delete, Results), Dark Mode toggle, `Invite` (Coming Soon modal) |
| `/forms/[id]/edit` | `src/app/forms/[id]/edit/page.tsx` | Form Builder with top tabs: `Content` (3-pane builder), `Workflow` (Logic Jump rule editor + mocked Actions), `Connect` (Coming Soon integrations), `Share` (Publish toggle, public link `/f/<slug>`, embed snippet, QR/social mock) |
| `/forms/[id]/results` | `src/app/forms/[id]/results/page.tsx` | Results Dashboard with sub-tabs: `Form performance` (KPIs + drop-off funnel), `Response summary` (charts & stats), `Responses` (table + detail drawer + CSV export + `Generate test response`) |
| `/preview/[id]` | `src/app/preview/[id]/page.tsx` | Full-screen interactive Preview of any `draft` or `published` form with Desktop/Mobile switcher bar |
| `/f/[slug]` | `src/app/f/[slug]/page.tsx` | Public Respondent Flow (no auth required, themed canvas, keyboard nav, session tracking, file upload, submit) |

### 8.2 Component Hierarchy (`src/components/`)
```text
src/components/
├── layout/
│   ├── TopBuilderHeader.tsx         # 56px header: Forms > Title, Center Tabs, Dark Mode, Share, Avatar B.
│   ├── ThemeModeProvider.tsx        # Workspace Dark Mode state persisted in localStorage
│   └── ComingSoonModal.tsx          # Typeform-styled modal for Payment, Connect, Invite
├── workspace/
│   ├── WorkspaceShell.tsx           # Left sidebar ("My workspace", "+ Create", Coming Soon links) + main area
│   ├── FormCardGrid.tsx             # Grid cards with theme swatch, status badge, counts
│   ├── FormListTable.tsx            # List view with responses, completion %, updated timestamp
│   └── CreateFormModal.tsx          # Blank form vs quick starter template picker
├── builder/
│   ├── BuilderContentView.tsx       # 3-pane layout: Outline | Stage | Settings/Design/Logic
│   ├── QuestionOutlineSidebar.tsx   # Left panel: Welcome, Drag-and-drop Questions, Endings, "+ Add content"
│   ├── AddContentModal.tsx          # Categorized pastel picker (Contact, Choice, Rating, Text, Other, Structure, Payment)
│   ├── BuilderStagePreview.tsx      # Center interactive preview + Desktop/Mobile viewport toggle
│   ├── QuestionSettingsPanel.tsx    # Right panel tabs: Question | Design | Logic
│   ├── ThemeEditorPanel.tsx         # 9 preset swatches + custom colors, font, radius, alignment, size
│   ├── LogicRuleEditor.tsx          # Right-panel "Logic +" & Workflow tab visual/structured rule builder
│   ├── WorkflowView.tsx             # Workflow tab: Branching rules list + mocked "Actions" panel
│   ├── ConnectView.tsx              # Connect tab: Webhook, Slack, Google Sheets, Notion Coming Soon cards
│   └── ShareView.tsx                # Share tab: Publish switch, copy /f/<slug>, embed code preview
├── respondent/
│   ├── RespondentPlayer.tsx         # Shared engine for /f/[slug] and /preview/[id]
│   ├── WelcomeSlide.tsx             # Full-screen Welcome screen
│   ├── QuestionSlide.tsx            # Renders single question with 400ms vertical transition
│   ├── EndingSlide.tsx              # Full-screen Ending screen + confetti + restart/redirect
│   ├── inputs/
│   │   ├── TextInputField.tsx       # short_text, long_text, email, number (underline style)
│   │   ├── ChoiceInputField.tsx     # multiple_choice ([A]/[B]/[C] keycaps) & dropdown
│   │   ├── YesNoInputField.tsx      # Y / N keycap cards
│   │   ├── RatingInputField.tsx     # 1..N stars/hearts/thumbs with number keycaps
│   │   └── FileUploadField.tsx      # Drag-and-drop + multipart upload progress + preview
│   ├── ProgressBar.tsx              # 4px top progress indicator
│   └── BottomNavControls.tsx        # Bottom-right ▲/▼ pill + "Powered by Typeform" badge
└── results/
    ├── ResultsShell.tsx             # 104px header with sub-tabs: Performance | Summary | Responses
    ├── PerformanceTab.tsx           # KPI cards (Views, Starts, Submissions, Completion %, Avg Time) + Funnel table
    ├── SummaryTab.tsx               # Per-question visual bars, rating distribution, recent text answers
    ├── ResponsesTab.tsx             # Searchable submissions table + CSV Export + Generate test response
    └── ResponseDetailDrawer.tsx     # Slide-over inspector with file download/inline image preview
```

---

## 9. Exact Typeform UI/UX Design Tokens

### 9.1 Creator Workspace & Builder Surfaces
| Token | Light Mode | Dark Mode (`html.dark`) | Usage |
|---|---|---|---|
| `--tf-bg-page` | `#FAFAFA` | `#191919` | App background |
| `--tf-bg-surface` | `#FFFFFF` | `#262627` | Cards, panels, top header |
| `--tf-bg-elevated` | `#F4F4F5` | `#2F2F31` | Hover rows, secondary inputs |
| `--tf-border` | `#E5E5E5` / `#E3E3E3` | `#3A3A3D` | Crisp 1px borders |
| `--tf-text-primary` | `#262627` | `#F5F5F5` | Headings, active labels |
| `--tf-text-secondary` | `#6B7280` | `#A1A1AA` | Metadata, helper labels |
| `--tf-btn-primary` | `#262627` (hover `#191919`) | `#FFFFFF` (text `#191919`) | Share, Publish, Save actions |
| `--tf-emerald` | `#026451` / `#047857` | `#10B981` | Published badge, positive metrics |
| `--tf-ai-bg` / `--tf-ai-accent` | `#F3EEFF` / `#8B5CF6` | `#2E2347` / `#A78BFA` | Logic / active highlight badges |

### 9.2 Header & Layout Dimensions
- **Builder / Workspace Top Header**: `56px` height (`h-14`), left breadcrumb `Forms > <Title>` (inline renameable), center tabs `Content | Workflow | Connect | Share | Results` with `2px solid #262627` (dark: `#FFFFFF`) active bottom border, right controls: `Dark Mode` icon toggle, `Preview` eye icon, `Share` / `Copy link` primary button, `?` help icon, Avatar `B.`.
- **Results Top Header**: `104px` total (`56px` main bar + `48px` sub-tab bar for `Form performance | Response summary | Responses`).

### 9.3 `+ Add content` Category Pastel Badges
| Category | Background Hex | Icon/Text Accent | Question Types |
|---|---|---|---|
| Contact info | `#FCE7F3` | `#9D174D` | `email` |
| Choice | `#EDE9FE` | `#5B21B6` | `multiple_choice`, `dropdown`, `yes_no` |
| Rating & ranking | `#D1FAE5` | `#065F46` | `rating` |
| Text & Video | `#DBEAFE` | `#1E40AF` | `short_text`, `long_text` |
| Other | `#FEF3C7` | `#92400E` | `number`, `file_upload` |
| Form structure | `#F3F4F6` | `#374151` | Welcome screen toggle, Ending screen |
| Payment *(Coming Soon)* | `#FEF3C7` + `Pro` pill | `#92400E` | `payment` (opens Coming Soon notice / mock card) |

### 9.4 Theme Picker 9 Preset Swatches
`#86A329`, `#5CD6C8`, `#FBCE37`, `#FA6B05`, `#379CFB`, `#D65C99`, `#521442`, `#026451`, `#0487AF`

Mapped to built-in `ThemePreset` rows seeded in Django:
1. **Pearl white** (`#FFFFFF` bg, `#262627` question, `#0445AF` answer/btn, swatch `#379CFB`)
2. **Classic blue** (`#0445AF` bg, `#FFFFFF` question/btn, `#0445AF` btn text, swatch `#0487AF`)
3. **Inky black** (`#191919` bg, `#F5F5F5` question, `#5CD6C8` answer/btn, swatch `#5CD6C8`)
4. **Forest green** (`#026451` bg, `#FFFFFF` question, `#FBCE37` btn, swatch `#026451`)
5. **Barceloneta** (`#FFF8EB` bg, `#262627` question, `#FA6B05` answer/btn, swatch `#FA6B05`)
6. **Sunset Coral** (`linear-gradient(135deg, #FF7E5F, #FEB47B)` bg, `#FFFFFF` question, swatch `#D65C99`)
7. **Olive Meadow** (`#F5F7ED` bg, `#262627` question, `#86A329` answer/btn, swatch `#86A329`)
8. **Royal Plum** (`#521442` bg, `#FFFFFF` question, `#FBCE37` answer/btn, swatch `#521442`)
9. **Golden Sand** (`#FFFBEB` bg, `#262627` question, `#FBCE37` btn, `#262627` btn text, swatch `#FBCE37`)

### 9.5 Respondent Canvas Tokens
- Full-viewport themed canvas (`min-h-screen`), centered block (`max-w-[680px] mx-auto px-6`).
- `4px` fixed top progress bar (`transition: width 300ms ease`).
- Smooth vertical slide + fade question transition: `400ms cubic-bezier(0.22, 1, 0.36, 1)`.
- Numbered indicator badge: `1 →` (`question_color` accent).
- Text/Email/Number inputs: transparent background, `border-b-2` underline (`border-current/30`, focus `border-current`), large `text-2xl`.
- Choice & Yes/No cards: translucent surface (`bg-current/5 hover:bg-current/10 border border-current/25`), `[A]`/`[B]`/`[C]` or `[Y]`/`[N]` `24px x 24px` square keycap badge; selected state shows crisp 2px border + checkmark.
- Action button (`OK ✓` or `Submit`): `button_color` fill, `button_text_color` text, `button_radius`, paired with `press Enter ↵` micro-hint (`text-xs opacity-70`).
- Bottom-right fixed controls: joined `▲` / `▼` navigation pill + `Powered by Typeform` badge.
