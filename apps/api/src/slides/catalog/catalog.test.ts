import { describe, expect, it } from 'vitest';
import { startApi } from '../slides.test-helpers.ts';
import { FIELDS, manifest } from './catalog.test-data.ts';

describe('GET /api/slides', () => {
  it('lists every slide with what the viewer needs', async () => {
    const { get } = await startApi({
      'Cell/r1/slide.json': manifest({ width: 300 }),
      'Paw/r1/slide.json': manifest(),
    });
    const response = await get('');
    expect(response.statusCode).toBe(200);
    const slide = { revision: 'r1', ...FIELDS, objective: { magnification: 60, immersion: 'Air' } };
    expect(response.json()).toEqual([
      { ...slide, id: 'Cell', name: 'Cell', width: 300 },
      { ...slide, id: 'Paw', name: 'Paw' },
    ]);
  });

  it('skips what it cannot show and says why', async () => {
    const { get, log } = await startApi({
      'Paw/1/other.json': manifest(),
      'Paw/2/slide.json': manifest({ version: 3 }),
      'Paw/3/slide.json': manifest({ codec: 'webp' }),
      'Paw/4/slide.json': manifest({ focusLevelsUm: [0.5] }),
      'Paw/5/slide.json': '{',
      'Paw/6/slide.json': manifest({ tileSize: undefined }),
      'Paw/7/slide.json': manifest({ sourceOptics: { magnification: 60 } }),
      'Paw/8/slide.json': manifest({ sourceOptics: undefined }),
      'Paw/9/slide.json': manifest(),
    });
    expect((await get('')).json()).toEqual([expect.objectContaining({ revision: '9' })]);
    expect(log.map((line) => (JSON.parse(line) as { msg: string }).msg).sort()).toEqual([
      'Skipped Paw/2/slide.json: version is 3, not 2',
      'Skipped Paw/3/slide.json: codec is webp, not avif',
      'Skipped Paw/4/slide.json: focusLevelsUm has no nominal level',
      expect.stringContaining('Skipped Paw/5/slide.json: '),
      'Skipped Paw/6/slide.json: tileSize is missing',
      'Skipped Paw/7/slide.json: immersionType is missing',
      expect.stringMatching('Skipped Paw/8/slide.json: .*sourceOptics.*undefined'),
    ]);
  });

  it('finds a new slide without a restart', async () => {
    const files: Record<string, string> = { 'Paw/r1/slide.json': manifest() };
    const { get } = await startApi(files);
    expect((await get('')).json()).toHaveLength(1);
    files['Cell/r1/slide.json'] = manifest();
    expect((await get('')).json()).toHaveLength(2);
  });

  it('answers 503 and not a shorter list if the storage fails', async () => {
    const { get, answers } = await startApi({ 'Paw/r1/slide.json': manifest() });
    // Both lists work, slide.json does not.
    answers.push(undefined, undefined, (_, response) => response.writeHead(403).end());
    expect((await get('')).statusCode).toBe(503);
    expect((await get('')).json()).toHaveLength(1);
  });
});
