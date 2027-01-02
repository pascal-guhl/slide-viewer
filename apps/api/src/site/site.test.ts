import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../app/app.ts';
import { EMPTY_STORAGE } from '../storage/fake-storage/fake-storage.constants.ts';

const FILES = {
  'web/index.html': 'web app',
  'web/main.js': 'web script',
  'architecture/index.html': 'architecture site',
  'architecture/assets/main.js': 'architecture script',
};

describe('built sites', () => {
  let siteRoot: string;

  beforeAll(() => {
    siteRoot = mkdtempSync(join(tmpdir(), 'site-'));
    for (const [path, content] of Object.entries(FILES)) {
      mkdirSync(dirname(join(siteRoot, path)), { recursive: true });
      writeFileSync(join(siteRoot, path), content);
    }
  });
  afterAll(() => {
    rmSync(siteRoot, { recursive: true });
  });

  const get = (url: string) =>
    buildApp({ s3: EMPTY_STORAGE, siteRoot }).inject({ method: 'GET', url });

  it.each([
    ['/', 'web app'],
    ['/main.js', 'web script'],
    ['/slides/RatPaw', 'web app'],
    ['/architecture/', 'architecture site'],
    ['/architecture/assets/main.js', 'architecture script'],
    ['/architecture/view/pan/', 'architecture site'],
  ])('GET %s answers with the %s', async (url, content) => {
    const response = await get(url);
    expect(response.statusCode).toBe(200);
    expect(response.body).toBe(content);
  });

  it('GET /architecture leads to the address with the slash', async () => {
    const response = await get('/architecture');
    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe('/architecture/');
  });

  it.each(['/unknown', '/api/unknown'])('GET %s answers 404', async (url) => {
    expect((await get(url)).statusCode).toBe(404);
  });
});

it('serves no pages without a site folder', async () => {
  const response = await buildApp({ s3: EMPTY_STORAGE }).inject({ method: 'GET', url: '/' });
  expect(response.statusCode).toBe(404);
});
