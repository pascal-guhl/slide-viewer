import { expect, it } from 'vitest';
import { API_ROUTE, HEALTH_STATUS, HTTP_STATUS } from './index.ts';

// All code and most tests take these values from here. Spelled out once more, a change by accident
// shows up.
it('keeps the addresses', () => {
  expect(API_ROUTE).toEqual({
    HEALTH: '/healthz',
    SLIDES: '/api/slides',
    TILE: '/api/slides/:id/:revision/tiles/:z/:x/:y',
  });
});

it('keeps the status codes and the health status', () => {
  expect(HTTP_STATUS).toEqual({
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    NOT_FOUND: 404,
    UNAVAILABLE: 503,
  });
  expect(HEALTH_STATUS).toEqual({ OK: 'ok' });
});
