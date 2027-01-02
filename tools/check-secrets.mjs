// Fails when a key from .env appears in the staged diff or in the given folders.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

if (!existsSync('.env')) {
  console.log('No .env here, nothing to compare.');
  process.exit(0);
}
const secrets = readFileSync('.env', 'utf8')
  .split('\n')
  .map((line) => /^(S3_\w*KEY\w*)=["']?([^"'\s]{8,})/.exec(line))
  .filter(Boolean)
  .map(([, name, value]) => ({ name, value }));

function stagedDiff() {
  return [
    [
      'staged diff',
      execFileSync('git', ['diff', '--cached', '--text'], { encoding: 'latin1', maxBuffer: 1e9 }),
    ],
  ];
}

function filesIn(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .map((path) => [path, readFileSync(path, 'latin1')]);
}

const folders = process.argv.slice(2);
const sources = folders.length > 0 ? folders.flatMap(filesIn) : stagedDiff();
const hits = sources.flatMap(([where, text]) =>
  secrets
    .filter(({ value }) => text.includes(value))
    .map(({ name }) => `${name} found in ${where}`),
);

console.log(`${secrets.length} keys compared with ${sources.length} sources`);
if (hits.length > 0) {
  console.error(hits.join('\n'));
  process.exit(1);
}
