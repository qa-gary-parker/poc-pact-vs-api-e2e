import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const timing = JSON.parse(readFileSync('results/timing.json', 'utf8'));
const readme = readFileSync('README.md', 'utf8');
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const suites = ['pactConsumer', 'pactVerify', 'e2e'];
const rows = Object.entries(timing.results) as [string, Record<string, { samplesMs: number[]; medianMs: number; minMs: number; maxMs: number }>][];

describe('results/timing.json', () => {
  it('comes from a CI run at a commit in this repo', () => {
    expect(timing.runnerOs).toBe('Linux');
    expect(timing.runner).toMatch(/^GitHub Actions /);
    expect(timing.runId).toBe('46902747896');
    expect(() => execFileSync('git', ['cat-file', '-e', `${timing.sha}^{commit}`])).not.toThrow();
  });

  it('has the baseline and the 11 changes, each with 7 samples per suite', () => {
    expect(rows.map(([id]) => id).sort()).toEqual(['baseline', ...Array.from({ length: 11 }, (_, i) => String(i + 1).padStart(2, '0'))].sort());
    expect(timing.runs).toBe(7);
    for (const [, r] of rows) for (const s of suites) expect(r[s].samplesMs).toHaveLength(7);
  });

  it('has medians and ranges that match the samples', () => {
    for (const [, r] of rows)
      for (const s of suites) {
        expect(r[s].medianMs).toBe(median(r[s].samplesMs));
        expect(r[s].minMs).toBe(Math.min(...r[s].samplesMs));
        expect(r[s].maxMs).toBe(Math.max(...r[s].samplesMs));
      }
  });
});

describe('README runtime table', () => {
  const base = timing.results.baseline;
  const row = (label: string) => readme.split('\n').find((l) => l.startsWith(`| ${label}`));

  it('quotes the baseline medians and ranges', () => {
    expect(row('Pact: write the contract')).toContain(`| ${base.pactConsumer.medianMs} ms | ${base.pactConsumer.minMs} to ${base.pactConsumer.maxMs} ms |`);
    expect(row('Pact: verify the provider')).toContain(`| ${base.pactVerify.medianMs} ms | ${base.pactVerify.minMs} to ${base.pactVerify.maxMs} ms |`);
    expect(row('API e2e')).toContain(`| ${base.e2e.medianMs} ms | ${base.e2e.minMs} to ${base.e2e.maxMs} ms |`);
    expect(row('Pact: both steps')).toContain(`| ${base.pactConsumer.medianMs + base.pactVerify.medianMs} ms |`);
  });

  it('quotes the per-change median ranges', () => {
    const range = (s: string) => {
      const m = rows.filter(([id]) => id !== 'baseline').map(([, r]) => r[s].medianMs);
      return `${Math.min(...m)} to ${Math.max(...m)} ms`;
    };
    expect(readme).toContain(`consumer ${range('pactConsumer')}, verify ${range('pactVerify')}, e2e ${range('e2e')}`);
  });
});
