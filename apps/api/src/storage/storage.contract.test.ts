// Checks the API with the real storage: npm run test:contract. Needs the keys in .env.
import { API_ROUTE, type Slide } from '@slide-viewer/api-contract';
import { expect, it } from 'vitest';
import { buildApp } from '../app/app.ts';
import { tileAddress } from '../slides/slides.test-helpers.ts';
import { createS3 } from './s3-client/s3-client.ts';
import { pixelSize, recordRanges } from './storage.test-helpers.ts';

process.loadEnvFile('../../.env');
// The client accepts the parts only with status 206.
const { s3, ranges } = recordRanges(createS3(process.env));
const app = buildApp({ s3 });
const list = await app.inject(API_ROUTE.SLIDES);
const slides = list.statusCode === 200 ? list.json<Slide[]>() : [];
const byId = new Map(slides.map((slide) => [slide.id, slide]));

it.each([
  ['RatPaw', 237824, 130048, 8.4848, { magnification: 60, immersion: 'Air' }],
  ['Malaria', 69376, 55808, 14.1414, { magnification: 100, immersion: 'Oil' }],
])('lists %s once: %i x %i pixels, %d per micron, %o', (id, width, height, scale, objective) => {
  expect(list.statusCode, list.body).toBe(200);
  expect(list.rawPayload.length).toBeLessThan(100_000);
  // With two revisions the viewer would show two slides with the same name.
  expect(slides.filter((slide) => slide.id === id)).toHaveLength(1);
  const slide = byId.get(id);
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
  const slide = `${id}/${byId.get(id)?.revision ?? ''}`;
  const response = await app.inject(tileAddress(tile, slide));
  expect(response.statusCode, response.body).toBe(200);
  expect(ranges.at(-1)).toEqual({ start, length });
  expect(response.rawPayload).toHaveLength(length);
  expect(pixelSize(response.rawPayload)).toBe(pixels);
});
