# Vaultify

A private document vault with categories, instant search, and a WhatsApp-style
"Message Yourself" self-chat — built as a layered Spring Boot + dual-database
application with a hand-built vanilla JS frontend.

This README is honest about what's here right now vs. what's scaffolded for
the next pass, since a project this size (enterprise auth, dual datasource,
a full SPA, an admin panel) is normally built in phases.

---

## What's fully built and runnable right now

**`/frontend`** — a complete, standalone static site. Open `frontend/index.html`
directly in a browser (or serve the folder with any static server) and every
page works end-to-end against a local mock data layer:

- `index.html` — landing page with the scattered-chat → organized-vault hero animation, features, product mockup, security panel, FAQ, testimonials, contact form
- `login.html` / `signup.html` — split-layout auth with password strength meter, show/hide password, full OTP flow with countdown + resend, success screen
- `dashboard.html` — the whole app shell: Dashboard, My Documents (grid/list, search/filter/sort/pagination), Upload (drag & drop with simulated progress), Categories (icon/color picker), **Self Chat** (WhatsApp-style bubbles, pin/edit/delete/search, emoji picker, drag-and-drop attachments, context menu, keyboard shortcuts), global Search, Activity log, Profile, Settings, and a role-gated Admin Panel
- `story.html` — the "Story Behind Vaultify" case-study page with a scroll-animated timeline, quote section, architecture diagram, and highlight cards

The frontend runs in **mock mode** (`MOCK_MODE = true` in `js/api.js`): auth,
files, categories and chat are all persisted to `localStorage` so you can
click through the entire product without the backend running. Every new
"account" starts with an empty vault and five default categories — no demo
files — matching the spec. There's an optional "Load a sample preview" link
on empty states purely so reviewers can see the populated UI; it's user-
triggered, not automatic.

**To connect the real backend:** set `MOCK_MODE = false` in
`frontend/js/api.js`. The request shapes already match the controllers below.

**`/backend`** — a Spring Boot 3 / Java 17 project with the full layered
architecture (`controller → service → repository → entity`), constructor
injection throughout, and the dual-datasource design working end to end for
authentication:

- `config/MySqlDataSourceConfig.java` + `config/PostgresDataSourceConfig.java` — two fully independent `DataSource` / `EntityManagerFactory` / `TransactionManager` beans, exactly as the spec requires (MySQL for users/OTP/categories/messages/activity; PostgreSQL for file metadata only)
- `config/SecurityConfig.java` + `security/*` — stateless JWT auth, BCrypt hashing, role-based rules (`/api/admin/**` requires `ROLE_ADMIN`)
- `entity/*` — `User`, `OtpCode`, `Category`, `Message`, `ActivityLog` (MySQL) and `entity/postgres/FileRecord` (PostgreSQL, metadata only — never file bytes)
- `service/AuthService.java`, `service/OtpService.java` — signup → OTP email → verify → login, with the five default (empty) categories created on verification
- `controller/AuthController.java` — `POST /api/auth/signup`, `/verify-otp`, `/resend-otp`, `/login`
- `scheduler/OtpCleanupScheduler.java` — purges expired OTP codes on a cron
- `exception/GlobalExceptionHandler.java` + `dto/ApiResponse.java` — consistent `{success, message, data, timestamp}` JSON on every endpoint

## What's scaffolded but not yet generated

The Files, Categories, Messages, Activity Logs and Admin **controllers/services**
follow the exact same pattern as `AuthController` → `AuthService`, and the
repositories they need (`FileRecordRepository`, `CategoryRepository`,
`MessageRepository`, `ActivityLogRepository`) already exist. This is the
natural next phase — say the word and I'll generate those controllers/services
next, plus the file-storage service (disk I/O + secure streaming downloads)
and the admin metadata-only endpoints.

---

## Running the frontend

No build step. Any static file server works:

```bash
cd frontend
python3 -m http.server 5500
# open http://localhost:5500
```

## Running the backend

Requires Maven, Java 17, a local MySQL instance, and a local PostgreSQL
instance (databases are auto-created by `application.properties` /
`createDatabaseIfNotExist=true` for MySQL; create `vaultify_postgres`
manually or run `sql/postgres_schema.sql`).

```bash
cd backend
cp .env.example .env   # fill in real credentials
mvn spring-boot:run
```

The API will be live at `http://localhost:8080/api`. Point
`frontend/js/api.js` → `BASE_URL` at it and set `MOCK_MODE = false`.

> Note: this project's dependencies (Spring Boot, MySQL/Postgres drivers,
> jjwt) need to be downloaded from Maven Central, so `mvn` needs normal
> internet access the first time you build.

---

## Design system

Warm neutral, productivity-app register (Drive / Notion / Linear), not a
dark, neon, glassmorphism-everywhere AI template:

| Token | Value |
|---|---|
| Background | `#f0f2f5` |
| Sidebar | `#1e2130` |
| Primary | `#3b5bdb` |
| Surface | `#ffffff` |
| Secondary surface | `#f7f8fa` |
| Border | `#dde1ea` |
| Text | `#1a1d2e` |
| Muted text | `#4b5168` |

Display type is **Sora**, body text is **Inter**, code/mono is **JetBrains
Mono** — all loaded from Google Fonts in each HTML `<head>`.

---

## Folder structure

```
vaultify/
├── frontend/
│   ├── index.html, login.html, signup.html, dashboard.html, story.html
│   ├── css/  (base, landing, auth, dashboard, story)
│   └── js/   (ui, api, auth, landing, dashboard, story)
├── backend/
│   ├── pom.xml, .env.example
│   └── src/main/
│       ├── java/com/vaultify/
│       │   ├── config/ controller/ dto/ entity/ repository/
│       │   ├── security/ service/ exception/ scheduler/
│       │   └── entity/postgres/  repository/postgres/
│       └── resources/application.properties
└── sql/
    ├── mysql_schema.sql
    └── postgres_schema.sql
```
