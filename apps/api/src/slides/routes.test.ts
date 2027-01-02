import { once } from 'node:events';
import { tilePath } from '@slide-viewer/api-contract';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { buildApp } from '../app/app.ts';
import { startStorage } from '../storage/fake-storage/fake-storage.ts';

const ABSENT = 0xffffffff;
const FIELDS = {
  width: 512,
  height: 256,
  tileSize: 256,
  pageTiles: 2,
  focusLevelsUm: [-0.5, 0, 0.5],
  pixelsPerMicron: 8,
};
/** A slide.json with the field names of the real ones. */
const manifest = (changes = {}) =>
  JSON.stringify({
    version: 2,
    codec: 'avif',
    ...FIELDS,
    regions: [],
    sourceOptics: { magnification: 60, numericalAperture: 0.8, immersionType: 'Air' },
    ...changes,
  });
const index = (...words: number[]) => new Uint8Array(new Uint32Array(words).buffer);

/** Level 9 has two tiles with three focus levels each, the levels below have one tile. */
const PAW = {
  'Paw/r1/slide.json': manifest(),
  'Paw/r1/z9/0/0.idx': index(0, 2, 5, 9, 11, ABSENT, 6),
  'Paw/r1/z9/0/0.bin': 'aabbbccccddeeeeee',
  'Paw/r1/z8/0/0.idx': index(ABSENT, ABSENT, 0, 4),
  'Paw/r1/z7/0/0.idx': index(ABSENT),
  'Paw/r1/z6/0/0.idx': index(0),
  'Paw/r1/z4/0/0.idx': index(5, 5, 3, 4),
  'Paw/r1/z4/0/0.bin': 'aaabbccc',
  'Paw/r1/z3/0/0.idx': index(0, 5, 5, 4),
  'Paw/r1/z2/0/0.idx': index(ABSENT, 0, ABSENT, 4),
  'Paw/r1/z2/0/0.bin': 'aaa',
};

const start = async (files: Readonly<Record<string, Uint8Array | string>> = PAW) => {
  const storage = await startStorage(files);
  const log: string[] = [];
  const stream = { write: (line: string) => void log.push(line) };
  const app = buildApp({ s3: storage.s3, logger: { level: 'warn', stream } });
  onTestFinished(() => app.close());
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
    const slide = { revision: 'r1', ...FIELDS, objective: { magnification: 60, immersion: 'Air' } };
    expect(response.json()).toEqual([
      { ...slide, id: 'Cell', name: 'Cell', width: 300 },
      { ...slide, id: 'Paw', name: 'Paw' },
    ]);
  });

  it('skips what it cannot show and says why', async () => {
    const { get, log } = await start({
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

describe('GET /api/slides/:id/:revision/tiles/:z/:x/:y', () => {
  it.each([
    ['9/0/0', 'bbb'],
    ['9/1/0', 'eeeeee'], // The last one of its page.
  ])('sends tile %s on the nominal focus level', async (tile, content) => {
    const { get } = await start();
    const response = await get(`/Paw/r1/tiles/${tile}`);
    expect(response.statusCode).toBe(200);
    expect(response.headers).toMatchObject({
      'content-type': 'image/avif',
      'cache-control': 'public, max-age=31536000, immutable',
    });
    expect(response.body).toBe(content);
  });

  it.each([
    ['an absent tile', 204, '8/0/0'],
    ['a tile on an empty page', 204, '7/0/0'],
    ['a tile with a broken index', 500, '6/0/0'],
    ['a tile without an index', 500, '5/0/0'],
    ['a tile that ends before it starts', 500, '4/0/0'],
    ['a tile that ends where it starts', 500, '3/0/0'],
    ['a tile in a file that is too short', 500, '2/0/0'],
    ['a tile beside the slide', 400, '9/2/0'],
    ['a tile above the slide', 400, '9/0/-1'],
    ['a tile below full resolution', 400, '10/0/0'],
    ['half a tile', 400, '9/0.5/0'],
    ['a letter', 400, '9/x/0'],
  ])('%s gets %i: %s', async (_, status, tile) => {
    const { get } = await start();
    expect((await get(`/Paw/r1/tiles/${tile}`)).statusCode).toBe(status);
  });

  it.each(['Paw/r2', 'Other/r1'])('the unknown slide %s gets 404', async (slide) => {
    const { get } = await start();
    const response = await get(`/${slide}/tiles/9/0/0`);
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ message: `There is no slide ${slide}` });
  });

  it('understands the addresses that tilePath builds', async () => {
    const { app } = await start();
    const tile = { z: 9, x: 1, y: 0 };
    const known = await app.inject(tilePath({ id: 'Paw', revision: 'r1' }, tile));
    expect(known.body).toBe('eeeeee');
    const unknown = await app.inject(tilePath({ id: 'Paw 50%', revision: 'r/1' }, tile));
    expect(unknown.json()).toMatchObject({ message: 'There is no slide Paw 50%/r/1' });
  });

  it('loads the list and the index of a page only once', async () => {
    const { get, requests } = await start();
    await Promise.all(['9/0/0', '9/1/0', '9/1/0'].map((tile) => get(`/Paw/r1/tiles/${tile}`)));
    await get('/Paw/r1/tiles/9/0/0');
    expect(requests).toEqual([
      '',
      'Paw/',
      'Paw/r1/slide.json',
      'Paw/r1/z9/0/0.idx',
      'Paw/r1/z9/0/0.bin bytes=2-4',
      'Paw/r1/z9/0/0.bin bytes=11-16',
      'Paw/r1/z9/0/0.bin bytes=2-4',
    ]);
  });

  it('stops the request to the storage when the browser cancels', async () => {
    const { app, get, answers, server, log } = await start();
    await get('');
    const closed = vi.fn();
    answers.push((_, response) => response.on('close', closed));
    const address = await app.listen({ port: 0, host: '127.0.0.1' });
    const cancel = new AbortController();
    const response = fetch(`${address}/api/slides/Paw/r1/tiles/9/0/0`, { signal: cancel.signal });
    await once(server, 'request');
    cancel.abort();
    await expect(response).rejects.toThrow('aborted');
    await vi.waitUntil(() => closed.mock.calls.length > 0);
    await app.close();
    expect(log).toEqual([]);
  });

  it('answers 503 and logs the reason without the key if the storage fails', async () => {
    const { get, answers, log } = await start();
    await get('');
    answers.push((request, response) => {
      const { authorization = '' } = request.headers;
      response.writeHead(403).end(`<Error><Code>SignatureDoesNotMatch</Code>
        <Message>${authorization}</Message>
        <AWSAccessKeyId>invented-key-id</AWSAccessKeyId></Error>`);
    });
    const response = await get('/Paw/r1/tiles/9/0/0');
    expect(response.statusCode).toBe(503);
    expect(log).toEqual([expect.stringContaining('Paw/r1/z9/0/0.idx: SignatureDoesNotMatch 403')]);
    expect([...log, response.body].join()).not.toMatch(/invented|AWS4/);
  });
});
