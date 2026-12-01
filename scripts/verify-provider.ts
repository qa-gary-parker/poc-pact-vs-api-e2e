import { Verifier } from '@pact-foundation/pact';
import { resolve } from 'node:path';

const providerDir = process.env.PROVIDER_DIR ?? resolve(import.meta.dirname, '../provider');
const { buildServer } = await import(`${providerDir}/server.ts`);

const app = buildServer();
const baseUrl = await app.listen({ port: 0, host: '127.0.0.1' });
let code = 0;
try {
  await new Verifier({
    provider: 'bookshop',
    providerBaseUrl: baseUrl,
    pactUrls: [resolve(import.meta.dirname, '../pacts/storefront-bookshop.json')],
    stateHandlers: {
      'book 1 exists': async () => {},
      'book 999 does not exist': async () => {},
      'books by Martin Fowler exist': async () => {},
    },
    logLevel: 'warn',
  }).verifyProvider();
} catch {
  code = 1;
} finally {
  await app.close();
}
process.exit(code);
