import { API_ROUTE } from '@slide-viewer/api-contract';
import { onTestFinished } from 'vitest';
import { buildApp } from '../app/app.ts';
import { startStorage } from '../storage/fake-storage/fake-storage.ts';
import type { Files } from '../storage/fake-storage/fake-storage.types.ts';

/** The address of a tile such as 9/0/0. tilePath takes numbers, this also 9/x/0. */
export function tileAddress(tile: string, slide = 'Paw/r1'): string {
  return `${API_ROUTE.SLIDES}/${slide}/tiles/${tile}`;
}

/** The API with these files in its storage. `log` gets every line that it writes. */
export async function startApi(files: Files) {
  const storage = await startStorage(files);
  const log: string[] = [];
  const app = buildApp({ s3: storage.s3, log: { write: (line) => void log.push(line) } });
  onTestFinished(() => app.close());
  return {
    ...storage,
    app,
    log,
    getSlides: () => app.inject(API_ROUTE.SLIDES),
    getTile: (tile: string, slide?: string) => app.inject(tileAddress(tile, slide)),
  };
}
