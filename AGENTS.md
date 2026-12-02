<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# CRM Wika — agent notes

Monorepo (Turborepo + Bun): `api/` (Hono + Drizzle), `web/` (React + Vite), shared `packages/@artisancode/*`. Per-app notes: [api/agents.md](api/agents.md), [web/agents.md](web/agents.md).

## Migrations

Production is live and has real data. From now on:

- **Incremental migrations only.** The existing baseline migration in `api/drizzle/migrations/` must never be edited, deleted, or regenerated.
- Every schema change is a new migration generated with `bun run drizzle:generate` and must apply cleanly to a database that already has data.
- **Never reset the production database.** Changes must stay compatible with existing data; include data backfills in the migration when needed.

## Web: dialogs are `SheetBase`

Every dialog/modal in `web/` uses `SheetBase` (`web/src/components/shared/sheet-base.tsx`): a dialog on desktop, a bottom sheet on mobile. Do not import `@/components/ui/dialog` or `@/components/ui/sheet` in pages or feature components. Confirmations use `ConfirmDialog` (`web/src/components/shared/confirm-dialog.tsx`).

## Web: tables and lists show skeletons while loading

While their first load runs, tables and lists show skeletons (`Skeleton` from `@/components/ui/skeleton`), never a bare "Memuat..." / "Loading..." text. `DataTable` does this itself: pass `loading` as "no data yet" (`isLoading`, never `isFetching`), and `refreshing`/`loadingMore` for refetches so the rows already on screen stay.

