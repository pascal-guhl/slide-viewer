/** The folders with the built sites, below SITE_ROOT. */
export const SITE_FOLDER = { WEB: 'web', ARCHITECTURE: 'architecture' } as const;
export const START_FILE = 'index.html';

export const SITE_ROUTE = {
  // Only the Angular router knows these pages.
  SLIDES: '/slides/*',
  ARCHITECTURE: '/architecture',
} as const;
