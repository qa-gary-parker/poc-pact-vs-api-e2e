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
npm test                # re-runs the matrix and checks it equals results/matrix.json
```

Versions are pinned: Node 24.14.1, `@pact-foundation/pact` 17.1.4, `fastify` 5.12.8, `vitest` 4.1.5, `tsx` 4.23.15.
