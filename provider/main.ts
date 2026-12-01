import { buildServer } from './server.ts';

const app = buildServer();
await app.listen({ port: Number(process.env.PORT ?? 3000), host: '127.0.0.1' });
