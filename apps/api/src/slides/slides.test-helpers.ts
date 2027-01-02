import { onTestFinished } from 'vitest';
import { buildApp } from '../app/app.ts';
import { startStorage } from '../storage/fake-storage/fake-storage.ts';
import type { Files } from '../storage/fake-storage/fake-storage.types.ts';

/** The API with these files in its storage. `log` gets every line that it writes. */
export const startApi = async (files: Files) => {
  const storage = await startStorage(files);
  const log: string[] = [];
  const app = buildApp({ s3: storage.s3, log: { write: (line) => void log.push(line) } });
  onTestFinished(() => app.close());
  const get = (url: string) => app.inject({ method: 'GET', url: `/api/slides${url}` });
  return { ...storage, app, get, log };
};
