# AI usage log

The whole assessment was built with Claude Code (Claude Opus) as a pair: I set the task, reviewed every plan and every change, made the decisions; the agent researched, proposed and implemented. The workflow is described in the [README](../README.md#ai-assisted-development).

Below is one example per stage of the work. Prompts are translated from Russian and shortened.

1. [Architecture: data ownership and the monolith](#1-architecture-data-ownership-and-the-monolith)
2. [Backend: the payments module in reviewable buckets](#2-backend-the-payments-module-in-reviewable-buckets)
3. [Workers: order expiry and per-job scaling](#3-workers-order-expiry-and-per-job-scaling)
4. [Frontend: the catalogue page and the conventions it produced](#4-frontend-the-catalogue-page-and-the-conventions-it-produced)
5. [Fixes: gap audit and the payment amount check](#5-fixes-gap-audit-and-the-payment-amount-check)
6. [Tests: from the order flow diagram to a risk-based set](#6-tests-from-the-order-flow-diagram-to-a-risk-based-set)
7. [Documentation: written for two readers](#7-documentation-written-for-two-readers)

---

## 1. Architecture: data ownership and the monolith

**2026-12-08.** Result: [ADR 0003](decisions/0003-modular-monolith-shared-db.md).

**Prompt.**

> Products and customers belong to modules built by another developer, and the brief allows changing the data structures. I see three options. 1) Work with the product snapshot through a mock API over JSON files and keep only orders in PostgreSQL. 2) Share the database with the products and customers modules and change stock there. 3) Keep a local copy from Kafka topics; I rejected this one, because stock must be current and decreased synchronously. Remember that other modules change stock too, every module must scale horizontally, and the database must handle write races. Am I right to choose option 2, or do we change the schema too much?

**AI response.** Option 2: a JSON mock cannot take concurrent writes from several instances, and an external stock API breaks the single transaction (order, stock, coupon, email request), which would need a saga. A conditional `UPDATE ... WHERE` handles races from any number of instances. It proposed writing to other modules' tables only through narrow ports.

**My review.**

- I challenged the port design: *"The adapter works badly here. You said yourself that the SQL implementation needs the transaction context and an HTTP one needs an idempotency key. An adapter must have one interface."* The agent agreed it was a leaking abstraction, reworked the ports around `orderId` as the key, and showed what one interface still cannot hide: an HTTP call is not atomic with the order, so compensation and a saga come back.
- I made the decision: a modular monolith on one shared database, several instances processing orders in parallel, payments and messages as separate modules that can be extracted later. Saga rejected on purpose, as too much complexity for this brief and its time limit.
- Before writing the ADR, the agent corrected one point of my wording: payments do affect the main order flow, only emails are fully decoupled. It also added an assumption I accepted: other modules change stock with conditional updates too.

---

## 2. Backend: the payments module in reviewable buckets

**2026-12-09 to 2026-12-10.** Commits `4455ec3`, `096bfe9`.

**Prompt.**

> The task is to design and implement the payments module: processing a payment, canceling it, refunds and everything around them. Start with the plan and the architecture.

**AI response.** A plan built on ADR 0004 and the schema: a provider abstraction with a registry, one idempotent function that applies a provider status from all three sources (webhook, synchronous response, reconciliation), one entry point through which payments change an order, the API, and six open questions.

**My review.** I answered the questions and asked:

> Break this complex task into small buckets, each doable with one simple request and easy to review. I will correct the buckets, then we start.

The agent split it into 23 buckets, each with its dependencies and a done criterion. I ran them in batches: *"B1 to B8 in a row, without my review. I will review the result of all eight."*

**Review of the batches (examples).**

- *"`PAYMENT_PROVIDER_*`: and if there are several providers?"* Configuration moved to one variable set per provider; I gave the final set.
- *"Why raw SQL?"* The agent had no reason; four queries moved to TypeORM.
- *"Use UUID v7."* The agent offered generating ids in the code or in the database; I chose the database (`DEFAULT uuidv7()`), which also cut payment creation from three queries to one or two.
- A new rule: a method that does not use `this` is `static` or a helper. I offered two ways for services that take a transaction manager: an optional manager or `static`. The agent argued for `static`: an optional manager would let these methods run outside the caller's transaction and break the outbox guarantee. I chose `static`. The rule is enforced by ESLint and recorded in `CLAUDE.md`.

**Verification.** Build, lint, the existing tests, and an end-to-end scenario script against both mock providers: 48 of 48 checks.

---

## 3. Workers: order expiry and per-job scaling

**2026-12-10.** Commits `1ce865d`, `250a983`.

**Prompt.** *"Next is order expiry. Propose a plan."*

**AI response.** The task restated with done criteria and a plan: extract the polling loop into a shared `PollingJob`; expire a batch with one conditional `UPDATE` over `FOR UPDATE SKIP LOCKED`; release stock sorted by product to avoid deadlocks with the API; request the email in the same transaction.

**My review.**

> We need to scale the worker horizontally, including a separate number of instances for messages, for expiry and so on. If a shared `PollingJob` does not break that, move to it. Go.

The agent added `WORKER_JOBS`: each process runs only the listed jobs.

After the implementation:

> For messages we have `messages.dispatcher`, for orders `order-expiry.job`. Is there a real difference? I also think all jobs and their files belong in `{module-name}/jobs`.

No real difference: the name was older than the shared base class. Jobs were renamed and moved to `jobs/` folders, the mail provider to `providers/` as in payments, in a separate commit. The layout rule went into `CLAUDE.md`.

**Verification.** A smoke script ran two worker replicas and four parallel passes over 31 overdue orders: each order expired exactly once, stock returned once, one email per order; fresh and paid orders untouched.

---

## 4. Frontend: the catalogue page and the conventions it produced

**2026-12-10.** Commit `907f45d`. Rules: [apps/frontend/README.md](../apps/frontend/README.md).

**Context.** The frontend was built one page per task. The Figma mockups were AI-generated and not made to the brief, so I set them as inspiration only.

The catalogue page was the first full page, and my review of it set the rules for the rest:

- **Styles out of markup.** I asked for styles in a separate file, built with a utility I remembered as `StyleSheet.create`. The agent pointed out that this is a React Native API, not Tailwind, and offered `tailwind-variants` (`tv`), already a dependency through HeroUI. I confirmed `tv` and removed the wrapper it proposed: `export const useStyles = tv({...})` in `use-{name}.styles.ts`. While checking the generated classes, the agent found that `tv` dropped our custom text sizes when merging classes, and fixed it with a shared `tv` config.
- **Structure.** Each component in its own folder; nesting of at most 3 levels.
- **Logic.** *"Business logic must not spread across files. It is collected in the page hook; components get what they need through props."*
- **API layer.** Plain exported functions and query keys in `{module}.api.ts`, `use…Data` hooks next to the page logic, helpers in `helpers/`. I removed two wrapper objects the agent had added.

After the restructuring: *"Much better."* Each rule went into the frontend README, and the next pages followed it.

---

## 5. Fixes: gap audit and the payment amount check

**2026-12-11.** Commit `d4fad2e`.

**Prompt.**

> Go through the brief, the code, the assumptions and the decisions. Is everything implemented, or did we forget something?

**AI response.** The features of sections 7.1 to 7.5 were complete; the gaps were the section 8 deliverables and five code issues: no failure mode in the mail mock, order counters not computed, payment amount and currency not checked against the provider, the health check answering 500 instead of 503, and an undocumented error reason. Each was closed as a separate task and commit.

**Example: the amount check.**

> Let's implement it. What is the plan, what complications can come up, and what extra work may appear?

The plan: one check in the single place every provider status passes through; on a successful payment with a different amount, record the payment, keep the order unpaid, refund automatically and log an error; a new mock mode that charges a different amount. Before approving, I asked:

> How do real systems handle such cases? How can they happen? Can a provider charge an unexpected fee?

The answer: provider fees are reported separately and do not change the charged amount. Real causes are an amount set on the client side, an order changed after its payment was created, integration errors such as minor units, and partial captures. In our design only our own bug could cause a mismatch, so the check is a safety net. I approved it.

**Verification.** *"Check it through the API and commit."* With the mock mode on: the order stayed New, the payment succeeded with 240 GBP against a 239 GBP order, an automatic refund with reason `amount_mismatch` was created, and payment was offered again.

---

## 6. Tests: from the order flow diagram to a risk-based set

**2026-12-11.** Commits `97ef0b2`, `ff03005`, then one commit per scenario. Result: [docs/tests.md](tests.md).

**Prompt (shortened).**

> We test the orders module only: the catalogue, pagination and customer data are out of scope. The whole flow from order creation to payment, cancellation, refund and expiry, with all negative cases; payments and emails are in scope. I propose to first draw a full diagram of how an order moves and what can happen at each stage. We may find weak spots just by drawing it. What did I miss, what is extra?

**AI response.** Additions to the scope: races, control of time without waiting 10 minutes, webhooks as untrusted input, provider failures, recovery after a worker crash, order ownership. Then [docs/order-flow.md](order-flow.md): state and sequence diagrams with failure points.

**The diagram found a real gap.** The backend did not check the payment window on coupon change and on cancel; only the frontend hid the buttons. Between the deadline and the expiry job, a customer could cancel an expired order through the API and get the coupon back, while expiry keeps the coupon used. Fixed before writing any test.

**How the tests were written.**

> Number all cases. Then for each case you show me the flow and explain the implementation. I give corrections and approval, you write the test, and we move to the next one.

The agent checked every test by breaking the code it covers, for example removing the amount check or the `WHERE status = Pending` condition, and confirming the test fails.

**My decisions along the way.**

- No magic strings or numbers in tests; values come from enums and constants of the code.
- Out-of-scope tests (health, catalogue) removed.
- Scenarios 04 to 07 delegated: *"Review the case, check, implement, commit. If you need my confirmation at any step, stop and wait."* When the agent started adding test files beyond the approved list, I stopped it and rolled back to the last approved scenario.
- Tests of the mock providers' own protocol removed, because the mocks will be replaced by real integrations. Tests of our behaviour on provider events and errors stayed. [docs/tests.md](tests.md) states which contract tests the real integrations will need.

**Result.** 7 integration scenarios with 59 tests against real PostgreSQL, 91 backend unit tests and 42 frontend unit tests.

---

## 7. Documentation: written for two readers

**2026-12-08 and 2026-12-11.**

The ADRs and assumptions are read by the agent before every task, so I treated them as instructions, not only as notes. When the agent turned an example of mine into a fixed API in an ADR:

> You have just fixed the API of the messages module that I gave as an example. This will make the AI follow exactly this contract, and that is not what I wanted. Review all decisions and assumptions: they must not box the AI in. They should state requirements, or give examples.

The agent rewrote every ADR and the assumptions as requirements, invariants and reasons, and marked names, signatures and numbers as examples. The rule is in `CLAUDE.md` and held for the rest of the project.

Documentation for the reviewer had the opposite constraint. For the tests overview:

> Describe which tests are written, why these were chosen (their criticality), which tests are still needed to close every critical point, and why tests with the real integrated systems are needed. Short and factual: nobody will read a wall of text.

The result is [docs/tests.md](tests.md): one table and three short lists.
