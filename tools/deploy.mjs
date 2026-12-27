// Puts one commit of main online: npm run deploy, or npm run deploy -- <commit> for an older one.
import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const SITE = 'https://playgroundp.de';
const PAGES = ['/healthz', '/', '/architecture/'];
const IMAGE = 'ghcr.io/pascal-guhl/slide-viewer';
const SERVER = 'viewer'; // Host alias in ~/.ssh/config
const FOLDER = '/opt/slide-viewer';

const IMAGE_TIMEOUT_MS = 600_000;
const SITE_TIMEOUT_MS = 120_000; // The first start also has to fetch a certificate.
const PAUSE_MS = 5_000;

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' });
const server = (command, input = '') =>
  execFileSync('ssh', [SERVER, `cd ${FOLDER} && ${command}`], { input, stdio: 'pipe' });

const retry = async (timeout, action) => {
  const end = Date.now() + timeout;
  for (;;) {
    try {
      return await action();
    } catch (error) {
      if (Date.now() > end) throw error;
      await sleep(PAUSE_MS);
    }
  }
};

const BUILD_LOGS = 'gh run list --workflow image.yml';
const SERVER_LOGS = `ssh ${SERVER} 'cd ${FOLDER} && docker compose logs --tail 80'`;

const step = async (name, logs, action) => {
  console.log(name);
  try {
    return await action();
  } catch ({ message, cause }) {
    // When fetch() fails, only the cause says why.
    console.error(`\nFailed: ${name}\n${message} ${cause?.code ?? ''}\nLogs: ${logs}`);
    process.exit(1);
  }
};

const commit = await step('Find the commit', 'git log --oneline origin/main', () => {
  git('fetch', '--quiet', 'origin', 'main');
  const sha = git('rev-parse', '--verify', `${process.argv[2] ?? 'origin/main'}^{commit}`).trim();
  git('merge-base', '--is-ancestor', sha, 'origin/main'); // Fails if it is not on main.
  return sha;
});
await step(`Wait for the image of ${commit}`, BUILD_LOGS, () =>
  retry(IMAGE_TIMEOUT_MS, () => server(`docker manifest inspect ${IMAGE}:${commit}`)),
);
await step('Copy the configuration', SERVER_LOGS, () => {
  for (const file of ['compose.yaml', 'Caddyfile']) {
    server(`cat > ${file}`, git('show', `${commit}:${file}`));
  }
  server('cat > .env', `IMAGE_TAG=${commit}\n`);
});
await step('Pull the image', SERVER_LOGS, () => server('docker compose pull --quiet'));
await step('Start the containers', SERVER_LOGS, () => server('docker compose up --detach --wait'));
// A changed Caddyfile does not restart Caddy.
await step('Load the Caddyfile', SERVER_LOGS, () =>
  retry(SITE_TIMEOUT_MS, () =>
    server('docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile'),
  ),
);
await step('Check the public addresses', SERVER_LOGS, () =>
  retry(SITE_TIMEOUT_MS, async () => {
    for (const page of PAGES) {
      const { ok, status } = await fetch(SITE + page);
      if (!ok) throw new Error(`${SITE}${page} answers ${status}`);
    }
  }),
);
console.log(`Online: ${PAGES.map((page) => SITE + page).join(' ')}`);
