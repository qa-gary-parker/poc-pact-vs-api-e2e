import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { listChanges, measure, readJson } from '../scripts/matrix-lib.ts';

const committed = readJson('results/matrix.json');

describe('results/matrix.json', () => {
  it('equals a fresh run against every patch', () => {
    expect(measure()).toEqual(committed.rows);
  });

  it('has one row per patch, and the control is the 11th', () => {
    const changes = listChanges();
    expect(changes).toHaveLength(11);
    expect(committed.rows.map((r: { id: string }) => r.id)).toEqual(changes.map((c) => c.id));
    expect(committed.rows.filter((r: { breaking: boolean }) => !r.breaking).map((r: { id: string }) => r.id)).toEqual(['11']);
  });

  it('has a summary that matches the rows', () => {
    const breaking = committed.rows.filter((r: { breaking: boolean }) => r.breaking);
    expect(committed.summary.breaking).toBe(10);
    expect(committed.summary.pactCaught).toBe(breaking.filter((r: { pact: { caught: boolean } }) => r.pact.caught).length);
    expect(committed.summary.e2eCaught).toBe(breaking.filter((r: { e2e: { caught: boolean } }) => r.e2e.caught).length);
    expect(committed.summary.controlFalseAlarms).toBe(0);
  });

  it('is the table in matrix.md', () => {
    const md = readFileSync('results/matrix.md', 'utf8');
    for (const r of committed.rows) {
      const cell = (s: { caught: boolean }) => (s.caught ? 'fails' : 'passes');
      expect(md).toContain(`| ${r.breaking ? r.id : 'C'} | ${r.change} | ${cell(r.pact)} | ${cell(r.e2e)} |`);
    }
  });
});
