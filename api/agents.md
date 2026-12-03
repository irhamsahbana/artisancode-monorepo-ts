# User Preferences

- Be objective and truthful, even if it may be difficult to hear.
- When editing files, always use absolute paths.
- When making changes to a file, explain why the change is being made.
- When generating code, add comments in English.
- **Shell & Package Manager**:
  - Use `fish` (preferred) or `bash` for shell commands.
  - Use `bun` for package management (installing dependencies).
  - **Running the App**: Use `bun run dev` for development.
  - **Verification**: Run `bun run lint:fix` and `bun run type-check` after changes.
- **Documentation Maintenance**:
  - The AI agent is authorized to update `AGENTS.md` and `docs/` files to keep them accurate.
  - **Protocol**:
    1. **Inform**: When making documentation changes, explicitly mention them in the final response (e.g., "Updated `docs/tech_stack.md` to reflect the new library").
    2. **Suggest**: If the AI detects that the codebase patterns (e.g., new folder structure, new library) deviate from the existing docs, it must **proactively suggest** updating the relevant documentation file.
- **Business Logic Verification (Usecase Layer)**:
  - **Think Before Coding**: When working on the `usecase` layer, proactively identify potential edge cases, business rules, and validation scenarios (e.g., uniqueness checks, state transitions).
  - **Confirm First**: Explicitly list these scenarios and ask the user for confirmation *before* implementing the logic.
- **Error Handling**:
  - Follow the guidelines in [Coding Conventions](docs/coding_conventions.md#error-handling).
  - Prioritize `AppError` for business logic and avoid generic errors.
- **Mapper Separation**:
  - For complex repo-to-entity transformations, extract mapping into `*.mapper.ts` within the module and keep repos focused on data access.

## Layer Layout and Tracing

- One exported function per file in `<name>.usecase/`, `<name>.handler/`, and `<name>.repo/`, each taking `(deps, ...args)`.
- The index file (`<name>.usecase.ts`, `<name>.handler/index.ts`, `<name>.repo.ts`) only wires dependencies and wraps every method in `withSpan('<Name>Usecase|Handler|Repo.<method>')` from `@artisancode/observability`.
- Shared private helpers stay in their own file in the folder (e.g. `helpers.ts`), not duplicated across files.
- New code in usecase, handler, and repo layers must follow this pattern.

## Repository Boundaries

- A repo queries only the tables its module owns. Data from another module goes through a port in `src/contracts/`, implemented in the owning module's repo and wired in `*.index.ts`.

## Table Column Order

Postgres stores columns in the order the Drizzle table lists them, and `drizzle:generate` writes `CREATE TABLE` in that order. Keep it readable, grouped from "what is this row" to "when":

1. `id`, then foreign keys that own the row.
2. Identifiers and lookup keys.
3. `status` (and `method`/`type`, the fields that decide how the rest is read).
4. Business data, one group per concept with a short comment above it.
5. Event timestamps, then `...timestamps` (`created_at`, `updated_at`) last.

Put new columns in their logical group in the Drizzle schema definition for readability, and squash schema changes into the baseline `0000_init` migration (delete `drizzle/migrations/` and run `bun run drizzle:generate --name init`, preserving any hand-written SQL).

## Integration Tests (Podman / Docker)

`bun run test:integration` needs Postgres. Empty `TEST_DATABASE_URL` to make Testcontainers start a throwaway `postgres:18-alpine` container, or point `TEST_DATABASE_URL` at your own throwaway Postgres:

```bash
podman machine start
export DOCKER_HOST="unix://$(podman machine inspect --format '{{.ConnectionInfo.PodmanSocket.Path}}')"
export TESTCONTAINERS_RYUK_DISABLED=true   # Ryuk fails on rootless Podman
TEST_DATABASE_URL= bun run test:integration
```

Test containers carry the label `jam-coffee-test=1` and `bun run test:integration` removes them afterwards (`scripts/rm-test-containers.sh`).

## First-Run Setup

The one-time setup token is stored in-memory per API process (printed to stdout on startup when 0 non-deleted users exist). First-run setup requires a single API replica, or entering the token printed by the specific replica handling `/api/setup`. Setup creates both the initial admin user and the `system_mail_settings` row (after `POST /api/setup/test-mail` and SMTP verification) in one transaction; `GET /api/setup/status` reports `needsSetup` and `hasSystemMail` (setup is complete only when both an admin and system mail exist).

## User Invitations

Users created via `POST /api/users` start with `status = 'invited'` and `invited_at = now()`, and receive an email invitation (7-day expiry, `INVITE_EXPIRY_DAYS`) after commit; email failure logs and returns `inviteSent: false` without rolling back the user. First OTP verification (`verify-login-code`) atomically activates `invited` → `active` if not expired; `POST /api/users/:id/resend-invite` resets `invited_at` and resends the invitation. Admins cannot manually set status to `invited` via `PUT /api/users/:id`.

## Environment & Encryption

- Required env vars per process role (`server`, `worker`, `scheduler`, `cron`) are defined in `REQUIRED_FOR` (and `GOWA_REQUIRED_FOR` when `WHATSAPP_PROVIDER=gowa`) in `src/config/env.schema.ts` and documented in `api/.env.example`. The required `--mode=<server|worker|scheduler|cron>` CLI flag (`src/config/app-mode.ts`) selects the process role; standalone CLI scripts (`seed`, `secrets:rotate`, `change_user_credentials`) use `loadScriptEnv` (`src/config/script-env.ts`) and do not require `--mode`.
- `ENCRYPTION_KEYS` (`<version>:<base64 32-byte key>[,...]`) replaces `SECRETS_ENCRYPTION_KEY`; required only for `server` and `worker` modes (`scheduler` and `cron` do not encrypt/decrypt). The first key encrypts and all keys decrypt (`src/common/encryption.ts`). Rotate keys with `bun run secrets:rotate`.
- **Encrypted columns at rest** (AES-256-GCM, per-row+column AAD via `systemMailPasswordContext` / `contactFieldContext` / `customerFieldContext`):
  - `system_mail_settings`: `encrypted_password`
  - `contacts`: `date_of_birth`, `birth_place`, `address`, `religion`, `spouse_name`, `spouse_occupation`, `children_names`, `children_occupation`, `profiling`, `notes`
  - `customers`: `npwp`, `skt`, `notes`
  - Rule: **encrypt in repo layer; never filter/sort encrypted columns in SQL** (filter in app code after decrypting, and register every new encrypted column in `scripts/rotate-secrets.ts`).
- Primary key IDs are UUIDv7 (DB default `uuidv7()`, app-side `Bun.randomUUIDv7()`).
- System SMTP configuration comes from `system_mail_settings` in the DB first and falls back to `SMTP_*` env vars (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`).

## Documentation Index

The technical details and guidelines for this project have been moved to the `docs/` directory. Please refer to them for specific instructions.

- [Tech Stack](docs/tech_stack.md)
- [Architecture](docs/architecture.md)
- [Coding Conventions](docs/coding_conventions.md)
- [Factory Pattern](docs/factory_pattern.md)
- [Drizzle Schema Structure](docs/drizzle_schema_structure.md)
- [Development Workflow](docs/development_workflow.md)
- [Commit Guidelines](docs/commit_guidelines.md)
- [Database Seeding](docs/seeding.md)
- [Deployment (Dokploy)](docs/deployment.md)

## Quick Summary

- **Architecture**: Modular Clean Architecture (`src/modules/[module_name]`)
- **Integrations**: Contract interfaces in `src/contracts/integration/`. Always depend on contracts, never concrete classes. Outbound REST clients (DOKU, PokeAPI, ...) live under `src/adapter/secondary/rest/`, alongside `adapter/secondary/repository/` (DB) and `adapter/secondary/cache/`. Non-REST integrations (mocks, SDK-based clients like S3) stay in `src/integrations/`.
