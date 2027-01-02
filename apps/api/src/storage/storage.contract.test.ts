// Checks the API with the real storage: npm run test:contract. Needs the keys in .env.
import type { Slide } from '@slide-viewer/api-contract';
import type { ByteRange } from '@slide-viewer/pyramid';
import { expect, it } from 'vitest';
import { buildApp } from '../app/app.ts';
import { createS3 } from './s3-client/s3-client.ts';

process.loadEnvFile('../../.env');
const s3 = createS3(process.env);
/** The parts of files that the API asked for. The client accepts them only with status 206. */
const ranges: ByteRange[] = [];
const app = buildApp({
  s3: {
    ...s3,
    read: (path, options) => {
      if (options?.range) ranges.push(options.range);
      return s3.read(path, options);
    },
  },
});
const list = await app.inject({ method: 'GET', url: '/api/slides' });
const slides = list.statusCode === 200 ? list.json<Slide[]>() : [];
const slideOf = (id: string) => slides.find((slide) => slide.id === id);

/** The box "ispe" holds the size. Its version and flags take the first four bytes. */
const pixelSize = (avif: Buffer) => {
  const content = avif.indexOf('ispe') + 'ispe'.length;
  return `${avif.readUInt32BE(content + 4)} x ${avif.readUInt32BE(content + 8)}`;
};

it.each([
  ['RatPaw', 237824, 130048, 8.4848, { magnification: 60, immersion: 'Air' }],
  ['Malaria', 69376, 55808, 14.1414, { magnification: 100, immersion: 'Oil' }],
])('lists %s once: %i x %i pixels, %d per micron, %o', (id, width, height, scale, objective) => {
  expect(list.statusCode, list.body).toBe(200);
  expect(list.rawPayload.length).toBeLessThan(100_000);
  // With two revisions the viewer would show two slides with the same name.
  expect(slides.filter((slide) => slide.id === id)).toHaveLength(1);
  const slide = slideOf(id);
  expect(slide).toMatchObject({ name: id, width, height, objective });
  expect(slide?.pixelsPerMicron).toBeCloseTo(scale, 3);
});

it.each([
  ['RatPaw', '10/3/1', 2973468, 6395, '161 x 252'],
  ['RatPaw', '10/1/0', 957207, 26908, '256 x 256'],
  ['RatPaw', '10/2/0', 2052390, 27526, '256 x 256'],
  ['RatPaw', '18/0/0', 0, 7491, '256 x 256'],
  ['RatPaw', '16/232/126', 631625, 734, '64 x 256'],
  ['RatPaw', '18/928/507', 738588, 4073, '256 x 256'],
  ['Malaria', '17/0/0', 0, 7004, '256 x 256'],
  ['Malaria', '14/33/13', 24347905, 11425, '224 x 256'],
  ['Malaria', '14/0/27', 374152, 3555, '256 x 64'],
])('%s %s starts at %i, has %i bytes and %s pixels', async (id, tile, start, length, pixels) => {
  const url = `/api/slides/${id}/${slideOf(id)?.revision ?? ''}/tiles/${tile}`;
  const response = await app.inject({ method: 'GET', url });
  expect(response.statusCode, response.body).toBe(200);
  expect(ranges.at(-1)).toEqual({ start, length });
  expect(response.rawPayload).toHaveLength(length);
  expect(pixelSize(response.rawPayload)).toBe(pixels);
});
