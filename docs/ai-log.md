# AI usage log

Required by assessment sections 4 and 8.7. Keep it up to date during the work: prompts, key excerpts of the conversation, what was verified manually and what was rejected.

## Entry format

- Date and time
- Task
- Prompt (shortened if long)
- What was produced
- What was verified or corrected manually

## Entries

### 2026-12-09 — Backend and frontend skeleton

**Task.** Initialize the NestJS backend and the React frontend with a minimal end-to-end check: the frontend fetches data from the backend and shows it.

**Prompt (translated, shortened).**

> Initialize the backend and the frontend: a simple "Hello, world", so that I can start both and get something from the backend shown on the frontend. The architecture and endpoints will be defined later.

**AI response.** Before writing code, the agent restated the task with done criteria (install, build, lint, run, data shown in the browser) and proposed a plan: one `GET /api/hello` endpoint, a Vite dev proxy for `/api` instead of CORS, a separate frontend `tsconfig`, and a list of new dependencies with a reason for each.

**Decisions before implementation.**

- Package scope `@orders/*` instead of `@fena/*`.
- All code in TypeScript, including tooling configuration.
- Node.js 24 instead of 22.
- Everything already in the repository was AI-generated and is to be verified, not taken as given.

**Follow-up prompt.** Start the backend and the frontend separately, each in its own terminal; add Swagger to the backend and print its URL on start.

**Result.**

- Backend: NestJS 12 with `GET /api/hello`, Swagger UI at `/api/docs`, URLs logged on start.
- Frontend: React and Vite; the page shows the backend response, with loading and error states.
- Separate commands: `pnpm dev:api` and `pnpm dev:web`.
- Issues found and resolved during implementation:
  - NestJS 12 is published as ESM only, so the backend became an ES module.
  - The Prettier import-sorting plugin in the existing config failed on decorators. Parser plugins were configured.
  - A TypeScript ESLint config needs either `jiti` or an experimental Node flag. `jiti` was chosen, so that IDE integrations (VS Code, WebStorm) load the config without extra settings.
- An inconsistency in the existing code was noted for later: the worker stub comment contradicts ADR 0003 and ADR 0006.

**Verification.** `pnpm build`, `pnpm lint` and `pnpm format:check` pass. The API answered directly and through the Vite proxy. Swagger UI returned 200, and the OpenAPI document contains the endpoint.

### 2026-12-09 — TypeORM, migrations and the products API

**Task.** Add TypeORM to the backend and connect to PostgreSQL. Rewrite the SQL schema drafts as TypeORM migrations. Add entities with Swagger metadata. Add a products module with `GET /products` (paginated list of id and name) and `GET /products/{id}` (the full product).

**Prompt (translated, shortened).**

> Add TypeORM to the backend, initialize the database connection, rewrite the migrations for TypeORM, add entity classes for all tables with Swagger decorators. Then create a products service and controller with two endpoints: a paginated list with name and id, and the full product by id.

**AI response.** The agent restated the task with done criteria and proposed a plan. The plan listed every new dependency with its purpose, how migrations and seed data are run, how BIGINT values reach JavaScript, the response shape of the list, and an integration test approach. Before starting, the agent asked three questions.

**Decisions.**

- The database connection uses the existing `DATABASE_URL`.
- Filtering the catalogue by the customer's currency is deferred to the orders work.
- The SQL drafts stay in place as an analysis artefact.
- Changes agreed in the earlier schema review are included: BIGINT for money, `price_minor` for the order item price, and VAT rates as reference data in a migration instead of the test seed.

**Result.**

- TypeORM data source shared by the application and the migration CLI. `synchronize` is off, and migrations do not run on application start, because several API instances would race.
- Commands: `pnpm db:migrate`, `pnpm db:revert`, `pnpm db:seed`.
- Entities for all ten tables with Swagger metadata.
- `GET /api/products?page&limit` and `GET /api/products/{id}`, with query validation and 404 for an unknown product.
- Issues found and resolved during implementation:
  - The `pg` driver returns BIGINT as a string. A column transformer converts it to a number and throws instead of silently losing precision outside the safe integer range.
  - Node cannot run a TypeScript `enum` from the shared package without compilation, so the shared package is now built to ESM.
  - Vitest (esbuild) does not emit decorator metadata, which NestJS dependency injection needs. Tests use the built-in `node:test` runner on compiled code, with no new dependencies.
  - A pnpm install script of a download-telemetry package (`@scarf/scarf`, pulled in by Swagger UI) was blocked by the supply-chain policy. It is explicitly denied in the workspace config.

**Verification.**

- All migrations were applied to an empty database, reverted one by one and applied again.
- TypeORM's `schema:log` showed no column differences between the entities and the schema.
- 13 integration tests ran against a dedicated PostgreSQL test database, recreated on every run. They cover pagination, invalid query parameters, the full product with numeric prices, missing prices, 404 and the OpenAPI document.

### 2026-12-09 — Project structure and conventions

**Task.** Restructure the backend and set project-wide conventions before the domain work starts.

**Decisions (prompts, translated and shortened).**

- Migration files are named `{timestamp}{xx}-{operation}-{name}`, where `timestamp` is `date +%s`, `xx` is the sequence number of migrations created together, and `operation` is `create`, `insert`, `update` and so on. Creating tables and filling lookup tables are separate migrations, for example `create-orders-tables` and `insert-order-status-table`.
- Types, enums and constants live in their own folders. Modules live in `src/modules/{module-name}`.
- Backend imports between top-level folders go through `package.json#imports` aliases (`#common`, `#config`, `#db`, `#modules`). The alias map and the new folder layout under `src/common` were set up by hand; the agent then rewrote all imports to match.
- The worker becomes an ES module, like the API and the frontend.
- `tsconfig.base.json` is split into common settings and a Node layer, so the frontend shares the common settings.

**AI response and result.**

- 11 migrations replaced the previous 5.
  - TypeORM reads the last 13 digits of a migration class name as its timestamp, and the agreed file pattern gives 12. Class names are `{Operation}{Name}{timestamp}0{xx}`. The rule is documented in the project instructions.
- The alias map needed two corrections to work at runtime:
  - Node subpath patterns need `*` in the key as well as in the target.
  - Targets pointing at TypeScript sources cannot run in Node. Each alias now has a `types` condition (sources, for TypeScript) and a `default` condition (`dist`, for Node).
- The development database still had the old migrations applied. A build with the old migrations was kept so that they could be reverted cleanly. After that the new migrations and the seed were applied.

**Verification.** Build, lint and format checks pass, and all tests pass. All 11 new migrations were reverted and applied again. The compiled API served `GET /api/products/P001` with alias-based imports.

### 2026-12-09 — Health check

**Prompt (translated).**

> Replace the hello module with health: the standard endpoint that tells whether the service is alive.

**Result.** `GET /api/health` returns `{ "status": "ok" }` and does not depend on the database: a restart does not fix a database outage, so a liveness check should not fail because of one. A separate readiness check with a database ping was proposed for later, if a load balancer needs it. The frontend now shows the backend status from this endpoint. A test covers the endpoint without a database.

**Verification.** 14 tests pass; build, lint and format checks pass.
