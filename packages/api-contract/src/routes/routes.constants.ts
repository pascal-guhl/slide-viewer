/** Every address of the API. A name after a colon stands for a value, as Fastify expects it. */
export const API_ROUTE = {
  HEALTH: '/healthz',
  SLIDES: '/api/slides',
  TILE: '/api/slides/:id/:revision/tiles/:z/:x/:y',
} as const;
