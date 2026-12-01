# legallens-frontend — isobar — agent index

> Auto-generated map of this codebase. Use it to scope reads before changing code.
> The short version for every session is `BRIEF.md` in this folder: conventions, quality bar, hotspots.
> Full data: `graph.json` in this folder. Regenerate: `isobar . --format json` (`codegraph` works too).
> Quick lookup: `isobar query --file PATH` · read list with the linking lines: `isobar bundle --file PATH`

## Summary
- **73** files · **177** import edges · **4** orphans · **4** not reached from an entry point
- Stack: React + Vite · languages: javascript 53, css 19, html 1
- Imports checked by the typescript 5.9.3 compiler for 53 files (exact resolution; type-only imports told apart); patterns for 20
- Git: `17f3eae`

## How to use with Cursor / Claude

1. Before changing a file, run `isobar query --file PATH` or look up `graph.json` (`imports` + `imported_by`).
2. Load the target file plus **1-hop neighbors** — usually enough for refactors.
3. `@`-mention specific paths from this index instead of whole directories.
4. Check **hubs** before editing widely-imported modules; check **cross-module** edges before moving code across packages.
5. Use `isobar bundle --file PATH` for a minimal ordered read list. It prints the exact line that connects each neighbor (`links` in graph.json), so you can often read those lines instead of whole files.
6. `type_only` imports don't run, but changing those types can still break the importer at compile time.

## Conventions (mined from the code)

Rules hold in 90%+ of cases, "mostly" in 75–90%. Exceptions are the files that break them; the full list is in graph.json.

- **rule** · Services never import hooks: all 8 imports between them go hooks → services. Example: `src/hooks/cases/useCreateCase.ts`.
- **rule** · Services never import pages: all 11 imports between them go pages → services. Example: `src/pages/auth/ForgotPassword.tsx`.
- **rule** · Hooks never import pages: all 9 imports between them go pages → hooks. Example: `src/pages/auth/SignIn.tsx`.
- **rule** · UI kit files never import pages: all 38 imports between them go pages → UI kit files. Example: `src/pages/auth/SignIn.tsx`.
- **rule** · Pages never import routers: all 14 imports between them go routers → pages. Example: `src/router/index.tsx`.
- **rule** · Layouts never import pages: all 8 imports between them go pages → layouts. Example: `src/pages/auth/VerificationFailed.tsx`.
- **mostly** · Only src/hooks/ and src/pages/ import @tanstack/react-query: 16 of 18 files that use it. Example: `src/hooks/auth/useLogin.ts`. Exceptions: `src/App.tsx`, `src/components/layout/AppHeader.tsx`.
- **rule** · Only src/pages/ import @hookform/resolvers: 5 of 5 files that use it. Example: `src/pages/auth/SignIn.tsx`.
- **rule** · Only src/pages/ import zod: 5 of 5 files that use it. Example: `src/pages/auth/SignIn.tsx`.
- **rule** · HTTP calls use `apiClient.delete`, `apiClient.get`, `apiClient.patch`, `apiClient.post`, not fetch or axios directly: 41 of 41 calls.
- **rule** · useMutation is called only from src/pages/ and src/hooks/: 12 of 13 files that use it. Example: `src/pages/auth/ForgotPassword.tsx`. Exceptions: `src/components/layout/AppHeader.tsx`.
- **rule** · useNavigate is called only from src/pages/ and src/hooks/: 10 of 11 files that use it. Example: `src/pages/auth/ForgotPassword.tsx`. Exceptions: `src/components/layout/AppHeader.tsx`.
- **rule** · useQueryClient is called only from src/pages/ and src/hooks/: 9 of 10 files that use it. Example: `src/hooks/auth/useLogin.ts`. Exceptions: `src/components/layout/AppHeader.tsx`.
- **mostly** · useQuery is called only from src/pages/ and src/hooks/: 8 of 9 files that use it. Example: `src/hooks/auth/useMe.ts`. Exceptions: `src/components/layout/AppHeader.tsx`.
- **rule** · Hooks use camelCase file names: 8 of 8. Example: `src/hooks/cases/useCreateCase.ts`.
- **rule** · Hook files are named useSomething: 8 of 8. Example: `src/hooks/cases/useCreateCase.ts`.
- **rule** · Hooks export by name, with no default export: 8 of 8. Example: `src/hooks/cases/useCreateCase.ts`.
- **rule** · Pages use PascalCase file names: 17 of 17. Example: `src/pages/auth/SignIn.tsx`.
- **rule** · Pages export by name, with no default export: 17 of 17. Example: `src/pages/auth/SignIn.tsx`.
- **mostly** · Services export by name, with no default export: 8 of 9. Example: `src/api/forensics.api.ts`. Exceptions: `src/api/client.ts`.
- **rule** · UI kit files use PascalCase file names: 5 of 5. Example: `src/components/ui/StatusBadge.tsx`.
- **rule** · UI kit files export by name, with no default export: 5 of 5. Example: `src/components/ui/StatusBadge.tsx`.
- **mostly** · Files in src/api/ are named *.api: 8 of 9. Example: `src/api/forensics.api.ts`. Exceptions: `src/api/client.ts`.

## Refactoring candidates (highest priority first)

15 functions have something to fix. Time complexity is estimated from loop structure: O(1) 275, O(n) 16. Priority weighs severity by how often the file changes.

- `src/pages/lawyer/CaseWorkspace.tsx:32` `CaseWorkspace` O(n) — Too much logic in one function: Split it into steps: give each block that does one job its own well-named function, and keep this one as the short sequence of steps. · A 252-line component: Move each section of the JSX into its own child component, and the state and effects (3 state hooks, 9 hooks in all) into a custom hook.
- `src/pages/admin/SuperAdmin.tsx:203` `SuperAdmin` O(n) — Too much logic in one function: Split it into steps: give each block that does one job its own well-named function, and keep this one as the short sequence of steps. · A 217-line component: Move each section of the JSX into its own child component, and the state and effects (1 state hooks, 11 hooks in all) into a custom hook.
- `src/pages/lawyer/Dashboard.tsx:20` `Dashboard` O(n) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths. · A 213-line component: Move each section of the JSX into its own child component.
- `src/pages/lawyer/Cases.tsx:27` `Cases` O(n) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths. · A 227-line component: Move each section of the JSX into its own child component, and the state and effects (4 state hooks, 6 hooks in all) into a custom hook.
- `src/pages/org/OrgAdmin.tsx:14` `OrgAdmin` O(n) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths. · A 105-line component: Move each section of the JSX into its own child component, and the state and effects (0 state hooks, 8 hooks in all) into a custom hook.
- `src/pages/lawyer/EvidencePanel.tsx:38` `EvidencePanel` O(n) — A 141-line component: Move each section of the JSX into its own child component, and the state and effects (1 state hooks, 6 hooks in all) into a custom hook.
- `src/pages/auth/ResetPassword.tsx:27` `ResetPassword` O(1) — A 106-line component: Move each section of the JSX into its own child component, and the state and effects (1 state hooks, 5 hooks in all) into a custom hook.
- `src/pages/lawyer/CreateCase.tsx:33` `CreateCase` O(n) — A 119-line component: Move each section of the JSX into its own child component.
- `src/pages/lawyer/ForensicsPanel.tsx:33` `ForensicsPanel` O(n) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths.
- `src/pages/lawyer/EvidencePanel.tsx:20` `categoryFor` O(1) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths.
- `src/router/guards.tsx:46` `RoleShell` O(1) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths.
- `src/components/layout/Sidebar.tsx:26` `Sidebar` O(n) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths.
- `src/components/layout/AppHeader.tsx:9` `AppHeader` O(n) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths.
- `src/api/cases.api.ts:20` `casesApi.listCases` O(1) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths.
- `src/components/ui/Button.tsx:16` `Button` O(1) — Many paths through one function: Move groups of checks into helpers (or a validation schema), so each function has a few paths.

Before refactoring one of these, read its step-by-step guide in `graph.json` (`refactor[i].guide`: the blocks that carry the complexity, ordered steps with lines and before / after sketches, and the checks).

## Design patterns in use

Found by their code signature ("structure") or only by names and folders ("naming"). Follow the same pattern for similar new code.

- **Server-state cache** (architecture, structure) — 17 files: `src/components/layout/AppHeader.tsx:14`, `src/hooks/auth/useLogin.ts:14`
- **Schema validation (DTOs)** (architecture, structure) — 4 files: `src/pages/auth/ForgotPassword.tsx:14`, `src/pages/auth/Register.tsx:13`
- **Layered architecture** (architecture, structure) — router → page → component → layout → hook → util → state → service → ui
- **Singleton** (creational, structure) — 1 file: `src/App.tsx:7`

## Authentication and security

- **Sessions & storage:** Auth token kept in localStorage — key auth_token (`src/api/client.ts:36`, `src/hooks/auth/useLogin.ts:22`)

Warnings (2):

- advisory: An auth token is stored in localStorage, where any script on the page can read it (XSS). An httpOnly cookie can’t be read by scripts. `src/api/client.ts:36`
- advisory: An auth token is stored in localStorage, where any script on the page can read it (XSS). An httpOnly cookie can’t be read by scripts. `src/hooks/auth/useLogin.ts:22`

## Entry points

- `index.html` — The page the browser loads first

## Routes (URL → file)

- `/auth` → `src/router/guards.tsx` (declared in `src/router/index.tsx:32`)
- `signin` → `src/pages/auth/SignIn.tsx` (declared in `src/router/index.tsx:35`)
- `register` → `src/pages/auth/Register.tsx` (declared in `src/router/index.tsx:36`)
- `forgot-password` → `src/pages/auth/ForgotPassword.tsx` (declared in `src/router/index.tsx:37`)
- `reset-email-sent` → `src/pages/auth/ResetEmailSent.tsx` (declared in `src/router/index.tsx:38`)
- `reset-password` → `src/pages/auth/ResetPassword.tsx` (declared in `src/router/index.tsx:39`)
- `password-updated` → `src/pages/auth/PasswordUpdated.tsx` (declared in `src/router/index.tsx:40`)
- `/auth` → `src/router/guards.tsx` (declared in `src/router/index.tsx:32`)
- `verification-pending` → `src/pages/auth/VerificationPending.tsx` (declared in `src/router/index.tsx:49`)
- `verification-failed` → `src/pages/auth/VerificationFailed.tsx` (declared in `src/router/index.tsx:50`)
- `/` → `src/router/guards.tsx` (declared in `src/router/index.tsx:32`)
- `dashboard` → `src/pages/lawyer/Dashboard.tsx` (declared in `src/router/index.tsx:59`)
- `cases` → `src/pages/lawyer/Cases.tsx` (declared in `src/router/index.tsx:60`)
- `cases/new` → `src/pages/lawyer/CreateCase.tsx` (declared in `src/router/index.tsx:61`)
- `cases/:caseId` → `src/pages/lawyer/CaseWorkspace.tsx` (declared in `src/router/index.tsx:62`)
- `admin` → `src/pages/admin/SuperAdmin.tsx` (declared in `src/router/index.tsx:63`)
- `org` → `src/pages/org/OrgAdmin.tsx` (declared in `src/router/index.tsx:64`)

## Data access (files that talk to a database, API or storage directly)

- **axios**: `src/api/client.ts`
- **browser storage**: `src/api/client.ts`, `src/hooks/auth/useLogin.ts`, `src/hooks/auth/useLogout.ts`, `src/hooks/auth/useMe.ts`
- **http**: `src/api/client.ts`
- **react-query**: `src/components/layout/AppHeader.tsx`, `src/hooks/auth/useLogin.ts`, `src/hooks/auth/useLogout.ts`, `src/hooks/auth/useMe.ts`, `src/hooks/auth/useRegister.ts`, `src/hooks/cases/useCase.ts`, `src/hooks/cases/useCases.ts`, `src/hooks/cases/useCreateCase.ts`, `src/hooks/cases/useUpdateCase.ts`, `src/pages/admin/SuperAdmin.tsx`, `src/pages/auth/ForgotPassword.tsx`, `src/pages/auth/ResetPassword.tsx` … +5

## HTTP calls this code makes

41 calls: 0 handled in this repo, 41 by another service (run `isobar workspace` to link them).

- `GET /api/super-admin/organizations` in `src/api/admin.api.ts:11`
- `POST /api/super-admin/organizations` in `src/api/admin.api.ts:23`
- `PATCH /api/super-admin/organizations/:param` in `src/api/admin.api.ts:28`
- `GET /api/super-admin/storage-overview` in `src/api/admin.api.ts:33`
- `GET /api/super-admin/users` in `src/api/admin.api.ts:38`
- `PATCH /api/super-admin/users/:param/quotas` in `src/api/admin.api.ts:43`
- `POST /api/auth/users/:param/verify-bar-id` in `src/api/admin.api.ts:48`
- `GET /api/organizations/my-org` in `src/api/admin.api.ts:53`
- `GET /api/organizations/lawyers` in `src/api/admin.api.ts:58`
- `POST /api/organizations/lawyers` in `src/api/admin.api.ts:63`
- `PATCH /api/organizations/lawyers/:param` in `src/api/admin.api.ts:69`
- `DELETE /api/organizations/lawyers/:param` in `src/api/admin.api.ts:74`
- `POST /api/auth/users/:param/reset-password` in `src/api/admin.api.ts:78`
- `GET /api/cases/:param/history` in `src/api/audit.api.ts:6`
- `GET /api/audit-logs` in `src/api/audit.api.ts:11`
- `POST /api/auth/login` in `src/api/auth.api.ts:20`
- `POST /api/auth/register-independent` in `src/api/auth.api.ts:43`
- `POST /api/auth/register` in `src/api/auth.api.ts:53`
- `GET /api/auth/me` in `src/api/auth.api.ts:61`
- `POST /api/auth/logout` in `src/api/auth.api.ts:80`
- `POST /api/auth/forgot-password` in `src/api/auth.api.ts:88`
- `POST /api/auth/reset-password` in `src/api/auth.api.ts:96`
- `GET /api/cases` in `src/api/cases.api.ts:21`
- `GET /api/cases/:param` in `src/api/cases.api.ts:42`
- `POST /api/cases` in `src/api/cases.api.ts:48`
- `PATCH /api/cases/:param` in `src/api/cases.api.ts:60`
- `DELETE /api/cases/:param` in `src/api/cases.api.ts:68`
- `GET /api/cases/:param/files` in `src/api/files.api.ts:13`
- `POST /api/cases/:param/files` in `src/api/files.api.ts:20`
- `DELETE /api/files/:param` in `src/api/files.api.ts:25`
- `GET /api/files/:param/preview` in `src/api/files.api.ts:29`
- `GET /api/cases/:param/forensics` in `src/api/forensics.api.ts:6`
- `POST /api/files/:param/analyze` in `src/api/forensics.api.ts:11`
- `POST /api/files/:param/reverse-search` in `src/api/forensics.api.ts:16`
- `GET /api/files/:param/reverse-search` in `src/api/forensics.api.ts:21`
- `GET /api/notifications` in `src/api/notifications.api.ts:6`
- `PATCH /api/notifications/:param/read` in `src/api/notifications.api.ts:11`
- `POST /api/notifications/read-all` in `src/api/notifications.api.ts:15`
- `POST /api/cases/:param/export` in `src/api/reports.api.ts:6`
- `GET /api/cases/:param/reports` in `src/api/reports.api.ts:11`

## Complexity hotspots (complex and often changed)

Complex code that changes often is where bugs tend to appear. Read these carefully before changing them; keep changes small (2025-11-18 to 2026-11-18).

- `src/pages/admin/SuperAdmin.tsx` — changed **1×** by 1 person, cognitive complexity 60 (worst function 19)
- `src/pages/lawyer/ForensicsPanel.tsx` — changed **2×** by 2 people, cognitive complexity 28 (worst function 13)
- `src/pages/lawyer/CaseWorkspace.tsx` — changed **2×** by 1 person, cognitive complexity 27 (worst function 21)
- `src/pages/lawyer/EvidencePanel.tsx` — changed **1×** by 1 person, cognitive complexity 41 (worst function 13)
- `src/router/guards.tsx` — changed **2×** by 1 person, cognitive complexity 18 (worst function 8)
- `src/pages/lawyer/Dashboard.tsx` — changed **2×** by 1 person, cognitive complexity 15 (worst function 11)
- `src/components/layout/Sidebar.tsx` — changed **2×** by 1 person, cognitive complexity 13 (worst function 12)
- `src/components/layout/AppHeader.tsx` — changed **2×** by 1 person, cognitive complexity 11 (worst function 8)
- `src/pages/lawyer/Cases.tsx` — changed **1×** by 1 person, cognitive complexity 18 (worst function 13)
- `src/pages/org/OrgAdmin.tsx` — changed **1×** by 1 person, cognitive complexity 17 (worst function 6)

## Most complex functions

15 of 291 functions are over a limit (cognitive > 15, cyclomatic > 10, nesting > 4, > 100 lines or > 5 parameters).

- `src/pages/lawyer/CaseWorkspace.tsx:32` `CaseWorkspace` — cognitive 21, cyclomatic 24, nesting 1, 252 lines
- `src/pages/admin/SuperAdmin.tsx:203` `SuperAdmin` — cognitive 19, cyclomatic 17, nesting 0, 217 lines
- `src/pages/lawyer/Cases.tsx:27` `Cases` — cognitive 13, cyclomatic 21, nesting 0, 227 lines
- `src/pages/lawyer/EvidencePanel.tsx:20` `categoryFor` — cognitive 13, cyclomatic 16, nesting 1, 12 lines
- `src/pages/lawyer/ForensicsPanel.tsx:33` `ForensicsPanel` — cognitive 13, cyclomatic 16, nesting 1, 99 lines
- `src/pages/lawyer/EvidencePanel.tsx:38` `EvidencePanel` — cognitive 13, cyclomatic 10, nesting 0, 141 lines
- `src/components/layout/Sidebar.tsx:26` `Sidebar` — cognitive 12, cyclomatic 20, nesting 0, 90 lines
- `src/pages/lawyer/Dashboard.tsx:20` `Dashboard` — cognitive 11, cyclomatic 21, nesting 0, 213 lines
- `src/components/layout/AppHeader.tsx:9` `AppHeader` — cognitive 8, cyclomatic 12, nesting 0, 83 lines
- `src/router/guards.tsx:46` `RoleShell` — cognitive 8, cyclomatic 12, nesting 1, 17 lines
- `src/pages/org/OrgAdmin.tsx:14` `OrgAdmin` — cognitive 6, cyclomatic 14, nesting 1, 105 lines
- `src/api/cases.api.ts:20` `casesApi.listCases` — cognitive 6, cyclomatic 11, nesting 0, 20 lines
- `src/components/ui/Button.tsx:16` `Button` — cognitive 5, cyclomatic 11, nesting 0, 40 lines
- `src/pages/auth/ResetPassword.tsx:27` `ResetPassword` — cognitive 5, cyclomatic 8, nesting 0, 106 lines

## High fan-in hubs (most imported)

- `src/types/index.ts` — imported by **22** files
- `src/components/ui/Button.tsx` — imported by **16** files
- `src/components/ui/Spinner.tsx` — imported by **9** files
- `src/components/ui/StatusBadge.tsx` — imported by **9** files
- `src/store/authStore.ts` — imported by **9** files
- `src/api/client.ts` — imported by **8** files
- `src/components/layout/AuthLayout.tsx` — imported by **8** files
- `src/pages/auth/AuthPages.module.css` — imported by **8** files
- `src/utils/homePath.ts` — imported by **7** files
- `src/api/auth.api.ts` — imported by **6** files
- `src/api/cases.api.ts` — imported by **5** files
- `src/components/ui/InputField.tsx` — imported by **5** files
- `src/pages/lawyer/CaseWorkspace.module.css` — imported by **4** files
- `src/hooks/auth/useLogout.ts` — imported by **3** files
- `src/api/admin.api.ts` — imported by **2** files

## Not reached from any entry point (possibly unused)

- `src/App.css`
- `src/components/ui/Card.module.css`
- `src/components/ui/Card.tsx`
- `src/store/uiStore.ts`

## Orphans (no internal import edges)

- `eslint.config.js`
- `src/App.css`
- `src/store/uiStore.ts`
- `vite.config.ts`

## Cross-module coupling

- `src/pages` → `src/components` — **46** edges (`src/pages/admin/SuperAdmin.tsx → src/components/ui/Button.tsx`; `src/pages/admin/SuperAdmin.tsx → src/components/ui/Spinner.tsx`; `src/pages/admin/SuperAdmin.tsx → src/components/ui/StatusBadge.tsx`)
- `src/router` → `src/pages` — **14** edges (`src/router/index.tsx → src/pages/admin/SuperAdmin.tsx`; `src/router/index.tsx → src/pages/auth/ForgotPassword.tsx`; `src/router/index.tsx → src/pages/auth/PasswordUpdated.tsx`)
- `src/pages` → `src/api` — **11** edges (`src/pages/admin/SuperAdmin.tsx → src/api/admin.api.ts`; `src/pages/admin/SuperAdmin.tsx → src/api/audit.api.ts`; `src/pages/auth/ForgotPassword.tsx → src/api/auth.api.ts`)
- `src/pages` → `src/hooks` — **9** edges (`src/pages/auth/Register.tsx → src/hooks/auth/useRegister.ts`; `src/pages/auth/SignIn.tsx → src/hooks/auth/useLogin.ts`; `src/pages/auth/VerificationFailed.tsx → src/hooks/auth/useLogout.ts`)
- `src/api` → `src/types` — **8** edges (`src/api/admin.api.ts → src/types/index.ts`; `src/api/audit.api.ts → src/types/index.ts`; `src/api/auth.api.ts → src/types/index.ts`)
- `src/hooks` → `src/api` — **8** edges (`src/hooks/auth/useLogin.ts → src/api/auth.api.ts`; `src/hooks/auth/useLogout.ts → src/api/auth.api.ts`; `src/hooks/auth/useMe.ts → src/api/auth.api.ts`)
- `src/pages` → `src/types` — **7** edges (`src/pages/admin/SuperAdmin.tsx → src/types/index.ts`; `src/pages/lawyer/CaseWorkspace.tsx → src/types/index.ts`; `src/pages/lawyer/Cases.tsx → src/types/index.ts`)
- `src/hooks` → `src/types` — **5** edges (`src/hooks/auth/useLogin.ts → src/types/index.ts`; `src/hooks/auth/useRegister.ts → src/types/index.ts`; `src/hooks/cases/useCases.ts → src/types/index.ts`)
- `src/pages` → `src/utils` — **5** edges (`src/pages/admin/SuperAdmin.tsx → src/utils/homePath.ts`; `src/pages/lawyer/CaseWorkspace.tsx → src/utils/homePath.ts`; `src/pages/lawyer/EvidencePanel.tsx → src/utils/homePath.ts`)
- `src/hooks` → `src/store` — **3** edges (`src/hooks/auth/useLogin.ts → src/store/authStore.ts`; `src/hooks/auth/useLogout.ts → src/store/authStore.ts`; `src/hooks/auth/useMe.ts → src/store/authStore.ts`)
- `src/pages` → `src/store` — **3** edges (`src/pages/auth/VerificationFailed.tsx → src/store/authStore.ts`; `src/pages/auth/VerificationPending.tsx → src/store/authStore.ts`; `src/pages/lawyer/Dashboard.tsx → src/store/authStore.ts`)
- `src` → `src/styles` — **2** edges (`src/index.css → src/styles/base.css`; `src/index.css → src/styles/tokens.css`)
- `src/components` → `src/store` — **2** edges (`src/components/layout/AppHeader.tsx → src/store/authStore.ts`; `src/components/layout/Sidebar.tsx → src/store/authStore.ts`)
- `src/router` → `src/components` — **2** edges (`src/router/guards.tsx → src/components/layout/PageLayout.tsx`; `src/router/guards.tsx → src/components/ui/Spinner.tsx`)
- `(root)` → `src` — **1** edges (`index.html → src/main.tsx`)

## Folder groups

- `src/api` — 9 files
- `src/components` — 18 files
- `src/hooks` — 8 files
- `src/pages` — 23 files
- `src/router` — 2 files
- `src/store` — 2 files
- `src/styles` — 2 files
- `src/types` — 1 files
- `src/utils` — 1 files
- `src` — 4 files
