# Database Seeding

The project uses a seeder split by table under `api/src/db/seed/`, run with Bun. Safe to re-run — existing records are skipped by unique columns.

Each table has its own file (`permissions.ts`, `roles.ts`, `users.ts`, `master-items.ts`, `areas.ts`, `products.ts`), sharing one DB connection from `client.ts`. `index.ts` orchestrates them in order.

## Seed Order

1. **Permissions** — rows from `PERMISSION_MODULES × PERMISSION_ACTIONS` matrix in `@artisancode/api-types`. Description auto-generated as `"<Module Label>: <Action Label>"`.
2. **Role** — one `Admin` role, linked to **all** 64 permissions via `role_permissions`.
3. **Users** — initial admin users (`Irham` with WA `82188449289`, `Fahri` with WA `85224377879`, and `Administrator` fallback `admin@wika.demo`), assigned to the Admin role. Passwords are random unless `SEED_PASSWORD_<KEY>` (e.g. `SEED_PASSWORD_IRHAM`, `SEED_PASSWORD_FAHRI`, `SEED_PASSWORD_ADMIN`) is set in `.env`, which keeps them stable across re-seeds.
4. **Master items** — `categories` rows for groups `segmentation`, `relation_status`, `visit_topic`. Areas are not part of the demo master data: `areas.ts` adds 159 real areas normalized from the `KOTA` column of the customer list ("List pelanggan 3 tahun.xlsx").
5. **Products** — catalog items from `web/src/data/products.ts`.

Transactional/demo data (customers, contacts, ratings, quotations, broadcasts) are no longer seeded:
- Real customer & contact data is loaded through the Excel import (see `scripts/convert_customer_excel.ts`).
- Quotations and broadcasts start empty in a clean production/staging environment.

## Run

```bash
DATABASE_URL=postgres://... bun src/db/seed/index.ts
```

Seeding does not require `--mode` (it only needs `DATABASE_URL`, normally loaded from `api/.env`). Run after `bun run drizzle:migrate` on a fresh database.

`index.ts` truncates all tables first. To add only the areas to an existing database (idempotent, no truncate):

```bash
DATABASE_URL=postgres://... bun src/db/seed/areas.ts
```

## Adding New Seeds

Add a new file in `seed/`:

1. Create `seed/my-table.ts` exporting an `async function seedMyTable()` (or `upsertX()` for singletons), importing the shared `db` from `./client`.
2. Import and call it from `index.ts`'s `main()` in the correct order (respect foreign keys — e.g. seed role before user).
3. Make the step **idempotent**: look up by a unique column and skip if it exists.
