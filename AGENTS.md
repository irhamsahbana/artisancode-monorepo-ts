<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# CRM Wika — agent notes

Monorepo (Turborepo + Bun): `api/` (Hono + Drizzle), `web/` (React + Vite), shared `packages/@artisancode/*`. Per-app notes: [api/agents.md](api/agents.md), [web/agents.md](web/agents.md).

## Migrations

**Pre-production (no real data yet):**

- Keep a single baseline migration `api/drizzle/migrations/0000_init.sql`.
- Squash every schema change into `0000_init`: delete `api/drizzle/migrations/` and regenerate (`bun run drizzle:generate --name init`), carrying over any hand-written SQL (extensions, triggers, custom indexes, seed statements) from the previous `0000_init.sql`.
- Local and deployed databases are reset and re-migrated from scratch; do not write backward-compatible code, dual-reads, fallbacks for removed env vars, or data backfills.
- This rule ends when the owner declares production data exists; from then on, migrations become incremental.

## Web: dialogs are `SheetBase`

Every dialog/modal in `web/` uses `SheetBase` (`web/src/components/shared/sheet-base.tsx`): a dialog on desktop, a bottom sheet on mobile. Do not import `@/components/ui/dialog` or `@/components/ui/sheet` in pages or feature components. Confirmations use `ConfirmDialog` (`web/src/components/shared/confirm-dialog.tsx`).

## Web: tables and lists show skeletons while loading

While their first load runs, tables and lists show skeletons (`Skeleton` from `@/components/ui/skeleton`), never a bare "Memuat..." / "Loading..." text. `DataTable` does this itself: pass `loading` as "no data yet" (`isLoading`, never `isFetching`), and `refreshing`/`loadingMore` for refetches so the rows already on screen stay.

