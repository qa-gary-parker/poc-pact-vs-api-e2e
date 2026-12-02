import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

export const root = resolve(import.meta.dirname, '..');
const strip = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

export type SuiteResult = { caught: boolean; failures: string[] };
export type Row = { id: string; change: string; breaking: boolean; pact: SuiteResult; e2e: SuiteResult };

export function listChanges() {
  return readdirSync(resolve(root, 'changes'))
    .filter((f) => f.endsWith('.patch'))
    .sort()
    .map((f) => ({ id: f.slice(0, 2), name: f.slice(3, -6), file: f }));
}

export function prepareProvider(patch?: string) {
  const dir = resolve(root, '.work/provider');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(resolve(root, '.work'), { recursive: true });
  cpSync(resolve(root, 'provider'), dir, { recursive: true });
  if (patch) {
    const r = spawnSync('patch', ['-s', '-p2', '-d', dir, '-i', resolve(root, 'changes', patch)], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`patch ${patch} failed: ${r.stdout}${r.stderr}`);
  }
  return dir;
}

const env = (providerDir: string) => ({ ...process.env, PROVIDER_DIR: providerDir, PACT_DO_NOT_TRACK: 'true', FORCE_COLOR: '0' });

export function runPact(providerDir: string): SuiteResult {
  const r = spawnSync('npm', ['run', '-s', 'verify:provider'], { cwd: root, env: env(providerDir), encoding: 'utf8' });
  const out = strip(r.stdout + r.stderr);
  const failures: string[] = [];
  const section = out.split('\nFailures:\n')[1]?.split('\nThere were')[0] ?? '';
  for (const block of section.split(/\n(?=\d+\) )/)) {
    const m = block.match(/^\d+\) .* - (.+)$/m);
    if (!m) continue;
    const details = [...block.matchAll(/^\s+\d+\.\d+\) (.+)\n\s+(.+)$/gm)].map((d) => `${d[1]}: ${d[2].trim().replace(/\$\[\d+\]/g, '$[*]')}`);
    failures.push(`${m[1]} [${details.join('; ')}]`);
  }
  if ((r.status !== 0) !== (failures.length > 0)) throw new Error(`pact verify exit ${r.status} but ${failures.length} failures parsed:\n${out}`);
  return { caught: r.status !== 0, failures };
}

export function runE2e(providerDir: string): SuiteResult {
  const r = spawnSync('npx', ['vitest', 'run', '--config', 'vitest.e2e.config.ts', '--reporter=json'], {
    cwd: root,
    env: env(providerDir),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const json = JSON.parse(r.stdout.slice(r.stdout.indexOf('{')));
  const results = json.testResults.flatMap((f: { assertionResults: { fullName: string; status: string }[] }) => f.assertionResults);
  const failures = results.filter((t: { status: string }) => t.status === 'failed').map((t: { fullName: string }) => t.fullName);
  if (results.length !== 8) throw new Error(`expected 8 e2e tests, got ${results.length}`);
  if ((r.status !== 0) !== (failures.length > 0)) throw new Error(`e2e exit ${r.status} but ${failures.length} failures`);
  return { caught: failures.length > 0, failures };
}

export function readJson(path: string) {
  return JSON.parse(readFileSync(resolve(root, path), 'utf8'));
}

export function measure() {
  const base = prepareProvider();
  const baseline = { pact: runPact(base), e2e: runE2e(base) };
  if (baseline.pact.caught || baseline.e2e.caught) throw new Error(`baseline is red: ${JSON.stringify(baseline)}`);
  const rows: Row[] = listChanges().map((c) => {
    const dir = prepareProvider(c.file);
    return { id: c.id, change: c.name, breaking: c.id !== '11', pact: runPact(dir), e2e: runE2e(dir) };
  });
  return rows;
}

