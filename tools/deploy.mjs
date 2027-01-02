// Puts one commit of main online: npm run deploy, or npm run deploy -- <commit> for an older one.
import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
// By its path, so that a deploy needs no npm install.
import { API_ROUTE } from '../packages/api-contract/src/index.ts';

const SITE = 'https://playgroundp.de';
const PAGES = [API_ROUTE.HEALTH, '/', '/architecture/', API_ROUTE.SLIDES];
const IMAGE = 'ghcr.io/pascal-guhl/slide-viewer';
const MAIN = 'origin/main';
const SERVER = 'viewer'; // Host alias in ~/.ssh/config
const FOLDER = '/opt/slide-viewer';
const GOOD_FILE = 'last-good'; // On the server: the last commit that passed every step.

const IMAGE_TIMEOUT_MS = 600_000;
const SITE_TIMEOUT_MS = 120_000; // The first start also has to fetch a certificate.
const PAUSE_MS = 5_000;

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' });
}

function server(command, input = '') {
  return execFileSync('ssh', [SERVER, `cd ${FOLDER} && ${command}`], {
    input,
    encoding: 'utf8',
    stdio: 'pipe',
  });
}

async function retry(timeout, action) {
  const end = Date.now() + timeout;
  for (;;) {
    try {
      return await action();
    } catch (error) {
      if (Date.now() > end) throw error;
      await sleep(PAUSE_MS);
    }
  }
}

const BUILD_LOGS = 'gh run list --workflow image.yml';
const SERVER_LOGS = `ssh ${SERVER} 'cd ${FOLDER} && docker compose logs --tail 80'`;

async function step(name, logs, action) {
  console.log(name);
  try {
    return await action();
  } catch ({ message, cause }) {
    // When fetch() fails, only the cause says why.
    console.error(`\nFailed: ${name}\n${message} ${cause?.code ?? ''}\nLogs: ${logs}`);
    process.exit(1);
  }
}

const commit = await step('Find the commit', `git log --oneline ${MAIN}`, () => {
  git('fetch', '--quiet', 'origin', 'main');
  const sha = git('rev-parse', '--verify', `${process.argv[2] ?? MAIN}^{commit}`).trim();
  git('merge-base', '--is-ancestor', sha, MAIN); // Fails if it is not on main.
  return sha;
});
// touch, because the file is missing before the first deploy.
const lastGood = await step('Reach the server', `ssh ${SERVER}`, () =>
  server(`touch ${GOOD_FILE} && cat ${GOOD_FILE}`),
);
const help =
  lastGood && lastGood !== commit
    ? `${SERVER_LOGS}\nGo back: npm run deploy -- ${lastGood}`
    : SERVER_LOGS;
await step(`Wait for the image of ${commit}`, BUILD_LOGS, () =>
  retry(IMAGE_TIMEOUT_MS, () => server(`docker manifest inspect ${IMAGE}:${commit}`)),
);
await step('Copy the configuration', help, () => {
  for (const file of ['compose.yaml', 'Caddyfile']) {
    server(`cat > ${file}`, git('show', `${commit}:${file}`));
  }
  server('cat > .env', `IMAGE_TAG=${commit}\n`);
});
await step('Pull the image', help, () => server('docker compose pull --quiet'));
await step('Start the containers', help, () => server('docker compose up --detach --wait'));
// A changed Caddyfile does not restart Caddy.
await step('Load the Caddyfile', help, () =>
  retry(SITE_TIMEOUT_MS, () =>
    server('docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile'),
  ),
);
await step('Check the public addresses', help, () =>
  retry(SITE_TIMEOUT_MS, async () => {
    for (const page of PAGES) {
      const { ok, status } = await fetch(SITE + page);
      if (!ok) throw new Error(`${SITE}${page} answers ${status}`);
    }
  }),
);
await step('Remember the commit', SERVER_LOGS, () => server(`cat > ${GOOD_FILE}`, commit));
console.log(`Online: ${PAGES.map((page) => SITE + page).join(' ')}`);
