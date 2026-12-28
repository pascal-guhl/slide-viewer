import { describe, expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { startStorage } from './fake-storage.ts';

const SLIDE = {
  width: 512,
  height: 256,
  tileSize: 256,
  pageTiles: 2,
  focusLevelsUm: [-0.5, 0, 0.5],
  pixelsPerMicron: 8,
  objective: { magnification: 60, immersion: 'Air' },
};
const manifest = (changes = {}) =>
  JSON.stringify({ version: 2, codec: 'avif', ...SLIDE, regions: [], ...changes });

const start = async (files: Readonly<Record<string, Uint8Array | string>>) => {
  const storage = await startStorage(files);
  const log: string[] = [];
  const stream = { write: (line: string) => void log.push(line) };
  const app = buildApp({ s3: storage.s3, logger: { level: 'warn', stream } });
  const get = (url: string) => app.inject({ method: 'GET', url: `/api/slides${url}` });
  return { ...storage, app, get, log };
};

describe('GET /api/slides', () => {
  it('lists every slide with what the viewer needs', async () => {
    const { get } = await start({
      'Cell/r1/slide.json': manifest({ width: 300 }),
      'Paw/r1/slide.json': manifest(),
    });
    const response = await get('');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([
      { id: 'Cell', name: 'Cell', revision: 'r1', ...SLIDE, width: 300 },
      { id: 'Paw', name: 'Paw', revision: 'r1', ...SLIDE },
    ]);
  });

  it('skips what it cannot show and says why', async () => {
    const { get, log } = await start({
      'Paw/1/other.json': manifest(),
      'Paw/2/slide.json': manifest({ version: 3 }),
      'Paw/3/slide.json': manifest({ codec: 'webp' }),
      'Paw/4/slide.json': manifest({ focusLevelsUm: [0.5] }),
      'Paw/5/slide.json': '{',
      'Paw/6/slide.json': manifest(),
    });
    expect((await get('')).json()).toEqual([expect.objectContaining({ revision: '6' })]);
    expect(log.map((line) => (JSON.parse(line) as { msg: string }).msg).sort()).toEqual([
      'Skipped Paw/2/slide.json: version is 3, not 2',
      'Skipped Paw/3/slide.json: codec is webp, not avif',
      'Skipped Paw/4/slide.json: focusLevelsUm has no nominal level',
      expect.stringContaining('Skipped Paw/5/slide.json: '),
    ]);
  });

  it('finds a new slide without a restart', async () => {
    const files: Record<string, string> = { 'Paw/r1/slide.json': manifest() };
    const { get } = await start(files);
    expect((await get('')).json()).toHaveLength(1);
    files['Cell/r1/slide.json'] = manifest();
    expect((await get('')).json()).toHaveLength(2);
  });

  it('answers 503 and not a shorter list if the storage fails', async () => {
    const { get, answers } = await start({ 'Paw/r1/slide.json': manifest() });
    // Both lists work, slide.json does not.
    answers.push(undefined, undefined, (_, response) => response.writeHead(403).end());
    expect((await get('')).statusCode).toBe(503);
    expect((await get('')).json()).toHaveLength(1);
  });
});
