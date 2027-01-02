import { DEFAULT_PORT } from './app/app.constants.ts';
import { buildApp } from './app/app.ts';
import { createS3 } from './storage/s3-client/s3-client.ts';

// The container image sets API_HOST, PORT and SITE_ROOT.
const port = Number(process.env['API_PORT'] ?? process.env['PORT'] ?? DEFAULT_PORT);
const host = process.env['API_HOST'] ?? 'localhost';

const app = buildApp({
  s3: createS3(process.env),
  siteRoot: process.env['SITE_ROOT'],
  logger: { level: 'warn' },
});
// Docker stops a container with SIGTERM and kills it after ten seconds.
process.once('SIGTERM', () => void app.close());
console.log(`API listening on ${await app.listen({ port, host })}`);
