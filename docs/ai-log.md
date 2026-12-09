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
