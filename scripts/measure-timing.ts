import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { listChanges, prepareProvider, root } from './matrix-lib.ts';

if (process.env.GITHUB_ACTIONS !== 'true') throw new Error('timing is measured on CI only');

const N = 7;
const env = (dir: string) => ({ ...process.env, PROVIDER_DIR: dir, PACT_DO_NOT_TRACK: 'true' });

function time(cmd: string, args: string[], dir: string) {
  const t = process.hrtime.bigint();
  spawnSync(cmd, args, { cwd: root, env: env(dir), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return Number(process.hrtime.bigint() - t) / 1e6;
}

const suites = {
  pactConsumer: () => ['npm', ['run', '-s', 'test:consumer']] as const,
  pactVerify: () => ['npm', ['run', '-s', 'verify:provider']] as const,
  e2e: () => ['npm', ['run', '-s', 'test:e2e']] as const,
};

const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const stats = (a: number[]) => ({ samplesMs: a.map((x) => Math.round(x)), medianMs: Math.round(median(a)), minMs: Math.round(Math.min(...a)), maxMs: Math.round(Math.max(...a)) });

const dirs = [{ id: 'baseline', dir: prepareProvider() }, ...listChanges().map((c) => ({ id: c.id, dir: prepareProvider(c.file) }))];
const out: Record<string, Record<string, ReturnType<typeof stats>>> = {};
for (const d of dirs) {
  out[d.id] = {};
  for (const [name, mk] of Object.entries(suites)) {
    const [cmd, args] = mk();
    time(cmd, [...args], d.dir);
    out[d.id][name] = stats(Array.from({ length: N }, () => time(cmd, [...args], d.dir)));
  }
}

const result = {
  runs: N,
  warmup: 1,
  sha: process.env.GITHUB_SHA,
  runId: process.env.GITHUB_RUN_ID,
  runner: process.env.RUNNER_NAME,
  runnerOs: process.env.RUNNER_OS,
  runnerImage: process.env.ImageVersion,
  node: process.version,
  results: out,
};
mkdirSync(resolve(root, 'timing-out'), { recursive: true });
writeFileSync(resolve(root, 'timing-out/timing.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(out.baseline, null, 2));
