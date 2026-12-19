# poc-pact-vs-api-e2e

Pact contract tests and an API e2e suite, run against 10 breaking changes to one provider. For each change: which suite fails.

**The question:** a provider ships a breaking change. Does the consumer's Pact contract catch it, does the API e2e suite catch it, or both?

**The answer:** each suite caught 8 of 10. They missed different changes. Neither suite raised a false alarm on the non-breaking control.

| # | Change | Pact | API e2e |
|---|---|---|---|
| 01 | Rename `price` to `priceCents` | fails | fails |
| 02 | `price` from number to string | fails | fails |
| 03 | Remove `author` from a book | fails | fails |
| 04 | `POST /orders` requires a new `shippingMethod` field | fails | fails |
| 05 | `POST /orders` returns 200 instead of 201 | fails | fails |
| 06 | Missing book returns 400 instead of 404 | fails | fails |
| 07 | `GET /orders/:id` renames `quantity` to `qty` | passes | fails |
| 08 | `createdAt` from ISO string to epoch number | fails | passes |
| 09 | Error body `error` renamed to `message` | fails | passes |
| 10 | Order status `pending` renamed to `created` | passes | fails |
| C | Control: add an optional `isbn` field | passes | passes |

- Pact misses 07: the consumer never calls `GET /orders/:id`, so the contract has no interaction for it.
- Pact misses 10: the consumer only needs `status` to be a string, so the contract matches on type.
- API e2e misses 08 and 09: the suite does not assert `createdAt` or the error body.
- Failing test names and Pact error lines for every change: [`results/matrix.md`](results/matrix.md).

Limits: one provider, one consumer, 10 changes chosen by the author. The e2e suite asserts what a typical black-box suite asserts: status codes, key fields and one error path per endpoint. A stricter e2e suite or a looser contract changes the counts.

## Runtime

Measured on a GitHub Actions `ubuntu-latest` runner (Linux, image 20261122.9.1, Node 24.14.1) in [run 46902747896](https://github.com/qa-gary-parker/poc-pact-vs-api-e2e/actions/runs/46902747896) at `f357f04`. Each figure is wall time for the whole `npm run` command, so it includes about one second of process start-up. One warm-up run, then 7 timed runs per suite on the clean provider.

| Suite | Median | Min to max |
|---|---|---|
| Pact: write the contract (consumer tests) | 1091 ms | 1084 to 1131 ms |
| Pact: verify the provider | 1002 ms | 968 to 1015 ms |
| Pact: both steps | 2093 ms | sum of the two medians |
| API e2e | 995 ms | 945 to 1036 ms |

- Both suites have 4 to 8 tests against an in-memory provider. Process start-up dominates, so the suites run in about the same time.
- Pact needs two commands: the consumer tests write the contract, then the provider replays it. Together they take about twice the e2e time.
- Medians for the same suites against each of the 11 changed providers: consumer 1096 to 1193 ms, verify 986 to 1291 ms, e2e 946 to 1022 ms. All samples are in [`results/timing.json`](results/timing.json).
- This says nothing about a real service. With a database, network calls and hundreds of tests, e2e time grows with the suite. Contract verification replays only the recorded interactions.

## How it is set up

- `provider/`: a Fastify bookshop API (`GET /books`, `GET /books/:id`, `POST /orders`, `GET /orders/:id`), in memory.
- `consumer/`: a storefront client. `client.pact.test.ts` writes the contract to `pacts/storefront-bookshop.json` (Pact JS, contract file, no broker).
- `scripts/verify-provider.ts`: replays the contract against the provider.
- `e2e/`: the API e2e suite. It starts the provider and calls it over HTTP.
- `changes/*.patch`: the 11 changes, each applied to a clean copy of `provider/`.
- The suites were committed before any patch. Check the order with `git log`. Neither suite was changed after that.

## Run it again

```bash
npm ci
npm run test:consumer   # rewrites pacts/
npm run test:e2e
npm run verify:provider
npm run measure         # rewrites results/matrix.json and matrix.md; runs the matrix twice and fails if they differ
npm run measure:timing  # CI only: refuses to run elsewhere
npm test                # re-runs the matrix and checks it equals results/matrix.json
```

Versions are pinned: Node 24.14.1, `@pact-foundation/pact` 17.1.4, `fastify` 5.12.8, `vitest` 4.1.5, `tsx` 4.23.15.

<!-- links:start -->
## Links

- Write-up: [Pact vs API E2E: Each Caught 8 of 10 Breaking Changes](https://garyparker.dev/blog/pact-vs-api-e2e-breaking-changes)
- Video: [youtu.be/ycZKxS9pwBU](https://youtu.be/ycZKxS9pwBU)
- More experiments: [garyparker.dev/measured](https://garyparker.dev/measured)
- Newsletter: [garyparker.dev/newsletter](https://garyparker.dev/newsletter)
<!-- links:end -->
