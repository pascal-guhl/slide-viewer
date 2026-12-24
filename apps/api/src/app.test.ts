import { expect, it } from 'vitest';
import { buildApp } from './app.ts';

it('GET /healthz answers 200 with status ok', async () => {
  const response = await buildApp().inject({ method: 'GET', url: '/healthz' });
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: 'ok' });
});
