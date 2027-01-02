import { once } from 'node:events';
import { API_ROUTE, tilePath } from '@slide-viewer/api-contract';
import { describe, expect, it, vi } from 'vitest';
import { HOST } from '../../storage/fake-storage/fake-storage.constants.ts';
import { refuseKey } from '../../storage/fake-storage/fake-storage.ts';
import { startApi, tileAddress } from '../slides.test-helpers.ts';
import { PAW } from './tiles.test-data.ts';

describe(`GET ${API_ROUTE.TILE}`, () => {
  it.each([
    ['9/0/0', 'bbb'],
    ['9/1/0', 'eeeeee'], // The last one of its page.
  ])('sends tile %s on the nominal focus level', async (tile, content) => {
    const { getTile } = await startApi(PAW);
    const response = await getTile(tile);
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
    const { getTile } = await startApi(PAW);
    expect((await getTile(tile)).statusCode).toBe(status);
  });

  it('says which tile the slide does not have', async () => {
    const { getTile } = await startApi(PAW);
    const response = await getTile('9/2/0');
    expect(response.json()).toMatchObject({ message: 'There is no tile 9/2/0' });
  });

  it.each(['Paw/r2', 'Other/r1'])('the unknown slide %s gets 404', async (slide) => {
    const { getTile } = await startApi(PAW);
    const response = await getTile('9/0/0', slide);
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ message: `There is no slide ${slide}` });
  });

  it('understands the addresses that tilePath builds', async () => {
    const { app } = await startApi(PAW);
    const tile = { z: 9, x: 1, y: 0 };
    const known = await app.inject(tilePath({ id: 'Paw', revision: 'r1' }, tile));
    expect(known.body).toBe('eeeeee');
    const unknown = await app.inject(tilePath({ id: 'Paw 50%', revision: 'r/1' }, tile));
    expect(unknown.json()).toMatchObject({ message: 'There is no slide Paw 50%/r/1' });
  });

  it('loads the list and the index of a page only once', async () => {
    const { getTile, requests } = await startApi(PAW);
    await Promise.all(['9/0/0', '9/1/0', '9/1/0'].map((tile) => getTile(tile)));
    await getTile('9/0/0');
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
    const { app, getSlides, answers, server, log } = await startApi(PAW);
    await getSlides();
    const closed = vi.fn();
    answers.push((_, response) => response.on('close', closed));
    const address = await app.listen({ port: 0, host: HOST });
    const cancel = new AbortController();
    const response = fetch(address + tileAddress('9/0/0'), { signal: cancel.signal });
    await once(server, 'request');
    cancel.abort();
    await expect(response).rejects.toThrow('aborted');
    await vi.waitUntil(() => closed.mock.calls.length > 0);
    await app.close();
    expect(log).toEqual([]);
  });

  it('answers 503 and logs the reason without the key if the storage fails', async () => {
    const { getSlides, getTile, answers, environment, log } = await startApi(PAW);
    await getSlides();
    answers.push(refuseKey);
    const response = await getTile('9/0/0');
    expect(response.statusCode).toBe(503);
    expect(log).toEqual([expect.stringContaining('Paw/r1/z9/0/0.idx: SignatureDoesNotMatch 403')]);
    const { S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = environment;
    // A signature starts with AWS4.
    [S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, 'AWS4'].forEach((secret) => {
      expect([...log, response.body].join()).not.toContain(secret);
    });
  });
});
