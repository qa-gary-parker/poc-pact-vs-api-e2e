import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { measure, root, type Row } from './matrix-lib.ts';

const first = measure();
const second = measure();
if (JSON.stringify(first) !== JSON.stringify(second)) throw new Error('two runs disagree');

const verdict = (r: Row) => (r.pact.caught && r.e2e.caught ? 'both' : r.pact.caught ? 'pact only' : r.e2e.caught ? 'e2e only' : 'neither');
const breaking = first.filter((r) => r.breaking);
const summary = {
  runs: 2,
  breaking: breaking.length,
  pactCaught: breaking.filter((r) => r.pact.caught).length,
  e2eCaught: breaking.filter((r) => r.e2e.caught).length,
  both: breaking.filter((r) => verdict(r) === 'both').length,
  pactOnly: breaking.filter((r) => verdict(r) === 'pact only').length,
  e2eOnly: breaking.filter((r) => verdict(r) === 'e2e only').length,
  neither: breaking.filter((r) => verdict(r) === 'neither').length,
  controlFalseAlarms: first.filter((r) => !r.breaking && (r.pact.caught || r.e2e.caught)).length,
};

const md = [
  '# Which suite catches each change',
  '',
  `Pact caught ${summary.pactCaught}/10, API e2e caught ${summary.e2eCaught}/10. Both ${summary.both}, pact only ${summary.pactOnly}, e2e only ${summary.e2eOnly}, neither ${summary.neither}. Control false alarms: ${summary.controlFalseAlarms}.`,
  '',
  '| # | Change | Pact | API e2e | Verdict |',
  '|---|---|---|---|---|',
  ...first.map((r) => `| ${r.breaking ? r.id : 'C'} | ${r.change} | ${r.pact.caught ? 'fails' : 'passes'} | ${r.e2e.caught ? 'fails' : 'passes'} | ${r.breaking ? verdict(r) : 'control'} |`),
  '',
  '## Failing tests',
  '',
  ...first.flatMap((r) => [
    `### ${r.id} ${r.change}`,
    '',
    ...(r.pact.failures.length ? ['Pact:', ...r.pact.failures.map((f) => `- ${f}`)] : ['Pact: passes']),
    ...(r.e2e.failures.length ? ['API e2e:', ...r.e2e.failures.map((f) => `- ${f}`)] : ['API e2e: passes']),
    '',
  ]),
].join('\n');

mkdirSync(resolve(root, 'results'), { recursive: true });
writeFileSync(resolve(root, 'results/matrix.json'), JSON.stringify({ summary, rows: first }, null, 2) + '\n');
writeFileSync(resolve(root, 'results/matrix.md'), md + '\n');
console.log(md.split('\n').slice(0, 20).join('\n'));
