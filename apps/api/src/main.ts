import { DEFAULT_HOST, DEFAULT_PORT, LOG_LEVEL, SETTING } from './app/app.constants.ts';
import { buildApp } from './app/app.ts';
import { createS3 } from './storage/s3-client/s3-client.ts';

const { env } = process;
const port = Number(env[SETTING.API_PORT] ?? env[SETTING.PORT] ?? DEFAULT_PORT);
const host = env[SETTING.API_HOST] ?? DEFAULT_HOST;

const app = buildApp({
  s3: createS3(env),
  siteRoot: env[SETTING.SITE_ROOT],
  logger: { level: LOG_LEVEL },
});
// Docker stops a container with SIGTERM and kills it after ten seconds.
process.once('SIGTERM', () => void app.close());
console.log(`API listening on ${await app.listen({ port, host })}`);
