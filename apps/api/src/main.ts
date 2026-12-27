import { buildApp } from './app.ts';

const DEFAULT_PORT = 3000;

// The container image sets API_HOST, PORT and SITE_ROOT.
const port = Number(process.env['API_PORT'] ?? process.env['PORT'] ?? DEFAULT_PORT);
const host = process.env['API_HOST'] ?? 'localhost';

const app = buildApp({ siteRoot: process.env['SITE_ROOT'] });
// Docker stops a container with SIGTERM and kills it after ten seconds.
process.once('SIGTERM', () => void app.close());
console.log(`API listening on ${await app.listen({ port, host })}`);
