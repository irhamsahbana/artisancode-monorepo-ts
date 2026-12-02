# Alignment Plan: `crm-wika` with `email-tracker`

Comparison between `crm-wika` and reference repo `/Users/codebeast/Documents/src/email-tracker`, with concrete decisions for each difference.

---

## 1. Repo Layout, Scripts, and Dockerfiles

| Area | `email-tracker` | `crm-wika` | Decision |
| --- | --- | --- | --- |
| Frontend app folder | `cms/` | `web/` | **Keep it** — `web/` is wired into Dokploy, `package.json` workspaces, and `web/Dockerfile`; renaming breaks deployment config for no gain. |
| Workspace package scope | `@email-tracker/*` (`types`, `api-types`, `http-client`, `logger`, `logger-pino`, `observability`, `phone`, `resilience`) | `@artisancode/*` (same 8 packages) | **Keep it** — package set is already identical; renaming scope across imports adds churn with no benefit. |
| Root `package.json` scripts | `dev`, `build`, `lint`, `type-check` | `dev`, `test`, `test:unit`, `test:integration`, `lint`, `format`, `lint:fix`, `type-check`, `changelog`, `prepare` (missing `build`) | **Change it** — add `"build": "turbo run build"` to root `package.json` so monorepo builds work from root. |
| `turbo.json` tasks | `dev`, `build` (`dependsOn: ["^build"]`), `lint`, `type-check` | Same plus `dev:worker`, `dev:scheduler`, `lint:fix`, `format`, `test`, `test:unit`, `test:integration` | **Keep it** — `crm-wika` actively runs `worker` and `scheduler` processes. |
| `api/Dockerfile` | `oven/bun:1-slim`, workspace `package.json` cache layer, `bun run drizzle:migrate && bun --preload ./src/otel.ts src/index.ts` | Identical pattern | **Keep it** — already aligned. |
| `web/Dockerfile` vs `cms/Dockerfile` | `oven/bun:1-slim`, `bun run build`, `CMD ["bun", "server.ts"]` | `oven/bun:1-slim`, `bun run build`, `CMD ["bun", "src/index.ts"]` (Bun server with `/api/*` proxy + `dist/` SPA fallback) | **Keep it** — already aligned in behavior. |

---

## 2. API Layering, Naming, Errors, Logging, Tracing, Tests, Env, Migrations

| Area | `email-tracker` | `crm-wika` | Decision |
| --- | --- | --- | --- |
| Primary adapters | `adapter/primary/rest/<mod>/` (`<mod>.index.ts`, `<mod>.schema.ts`, `<mod>.handler/`) + `adapter/primary/mcp/` | `adapter/primary/rest/<mod>/` + `adapter/primary/queue/` (no MCP) | **Keep it** — `crm-wika` is an internal CRM without MCP requirements and has BullMQ queue consumers. |
| Secondary adapters | `adapter/secondary/repository/<mod>/<mod>.repo.ts` + `<mod>.repo/<op>.ts` | Same, plus `adapter/secondary/rest/` (DOKU) and `adapter/secondary/cache/` | **Keep it** — `crm-wika` needs outbound REST and cache adapters. |
| Usecase / Handler / Repo 1-fn-per-file | `<mod>.usecase/<op>.ts`, `<mod>.handler/<op>.ts`, `<mod>.repo/<op>.ts` | Same pattern already used in `crm-wika` | **Keep it** — already aligned. |
| Tracing spans (`withSpan`) | Every method in `<mod>.usecase.ts`, `<mod>.handler/index.ts`, and `<mod>.repo.ts` wrapped in `withSpan('<Mod>Usecase|Handler|Repo.<op>')` | Handlers wrapped; some usecases (`user.usecase.ts` wraps 3/8) and almost all repos (`user.repo.ts`, etc.) missing `withSpan` | **Change it** — wrap missing usecase and repo methods in `withSpan` in their index files. |
| Contracts & Entities | `src/contracts/<mod>.contract.ts`, `src/entities/<mod>.entity.ts` | Identical structure | **Keep it** — already aligned. |
| `common/` & `AppError` | `AppError(ErrorCode, msg, opts)` in `packages/types`, `errorHandler`, `responseSuccess` with `toSnakeCase`, `executor.ts` (`getExecutor`/`transactor`) | Identical structure | **Keep it** — already aligned. |
| Logging | `@email-tracker/logger` (Winston) / `@email-tracker/logger-pino` switched via `APP_LOGGER` | `@artisancode/logger` / `@artisancode/logger-pino` switched via `APP_LOGGER` | **Keep it** — already aligned. |
| Unit tests layout | `src/modules/**/__tests__/*.test.ts`, `src/adapter/primary/rest/**/__tests__/*.test.ts` with inline fakes | Same layout (`test:unit` runs `src/modules/ src/adapter/primary/rest/ src/common/store/ src/common/middlewares/ src/config/`) | **Keep it** — already aligned. |
| Integration test harness | `src/__tests__/helpers/db.ts` labels containers `jam-coffee-test=1`; `test:integration` runs `scripts/rm-test-containers.sh` afterwards (Podman + Docker safe) | `src/__tests__/helpers/db.ts` uses `docker stop` on first `postgres:18-alpine` container without label or cleanup script | **Change it** — add `api/scripts/rm-test-containers.sh`, label test containers, and invoke cleanup in `test:integration`. |
| Env schema (`REQUIRED_FOR`) | `api/src/config/env.schema.ts` defines `REQUIRED_FOR` per `AppMode` (`api`, `scheduler`) | `api/src/config/env.schema.ts` validates one flat Zod schema for all `--cmd` modes (`server`, `worker`, `scheduler`, `cron`) | **Risky** — tightening or splitting `REQUIRED_FOR` per `--cmd` mode could break deployed Dokploy `worker`/`scheduler` containers if env vars differ; needs owner decision. |
| Migrations workflow | `api/drizzle/migrations/` incremental only, `drizzle:generate` / `drizzle:migrate` | Same (`0000_init.sql` baseline + `drizzle:generate` / `drizzle:migrate`) | **Keep it** — already aligned; keep existing history untouched. |
| First-run setup & credentials TUI | `api/src/modules/setup` (STDOUT one-time setup token when 0 users, `GET /status`, `POST /`) + `api/scripts/change_user_credentials` | `api/src/db/seed/users.ts` seeds fixed demo users; no `/setup` flow or credentials TUI | **Change it (Step 2)** — port first-run setup flow and `change_user_credentials` TUI adapted to `crm-wika` users/roles. |

---

## 3. Frontend Conventions (`web/` vs `cms/`)

| Area | `email-tracker` (`cms/`) | `crm-wika` (`web/`) | Decision |
| --- | --- | --- | --- |
| `SheetBase` for every dialog | `cms/src/components/shared/sheet-base.tsx`; no raw `ui/dialog` or `ui/sheet` imports in pages/features | Uses `ResponsiveDialog` (`web/src/components/shared/responsive-dialog.tsx`), and `customer-import-dialog.tsx` / `project-import-dialog.tsx` import `@/components/ui/dialog` directly | **Change it** — add `SheetBase` (`web/src/components/shared/sheet-base.tsx`) and migrate raw `@/components/ui/dialog` imports (`customer-import-dialog.tsx`, `project-import-dialog.tsx`) to `SheetBase` (keeping `ResponsiveDialog` re-exported or migrated cleanly). |
| `ConfirmDialog` | `cms/src/components/shared/confirm-dialog.tsx` built on `SheetBase` | No shared `ConfirmDialog` component | **Change it** — add `web/src/components/shared/confirm-dialog.tsx` built on `SheetBase`. (Migrating all existing inline delete confirmations across pages can be done incrementally; only use it in new/touched flows for now.) |
| `DataTable` skeletons & `refreshing`/`loadingMore` | `DataTable` renders `Skeleton` rows/cards on `loading`, `opacity-60` on `refreshing`, `CardSkeleton` on `loadingMore`; no bare `"Loading..."` text | `DataTableDesktopView` and `DataTableMobileView` render `"Memuat..."` text; detail pages (`contact-profile.tsx`, `project-detail.tsx`, `customer-detail/index.tsx`, `business-profile/index.tsx`) also render `"Memuat..."` | **Change it** — update `DataTable` to use `Skeleton` rows/cards + `refreshing`/`loadingMore`, and replace bare `"Memuat..."` in those detail views with `Skeleton`. |
| Tabs / table state in URL | `useServerTable` owns `page`, `q`, `filterKeys` in `useSearchParams()`; tabs use `tab` search param | `useServerTable` already owns `page`, `q`, `filterKeys` in `useSearchParams()`; detail pages use `useSearchParams` | **Keep it** — already aligned. |
| i18n | `cms/src/i18n/index.tsx` (`en` / `id` dictionary + `useT()`) | Indonesian-only UI strings | **Keep it** — `crm-wika` is an Indonesian-only internal app for Wika Beton; adding an i18n layer adds overhead nobody asked for. |

---

## 4. Agent Docs (`AGENTS.md`, `api/agents.md`)

| Area | `email-tracker` | `crm-wika` | Decision |
| --- | --- | --- | --- |
| Root `AGENTS.md` | Documents monorepo layout, incremental migrations rule, `REQUIRED_FOR`, `SheetBase`/`ConfirmDialog`, `DataTable` skeletons | Only contains the Turborepo managed block | **Change it** — add `crm-wika` monorepo notes (preserving the Turborepo managed block). |
| `api/agents.md` | Includes `Layer Layout and Tracing`, `Repository Boundaries`, `Idempotency`, `Table Column Order`, and `Integration Tests (Podman / Docker)` | Missing `Layer Layout and Tracing`, `Repository Boundaries`, `Table Column Order`, and `Integration Tests (Podman / Docker)` | **Change it** — add those sections to `api/agents.md`. |
